// backend/src/wallet/wallet.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DepositDto } from './dto/deposit.dto';

const DAILY_DEPOSIT_LIMIT = 20000;

@Injectable()
export class WalletService {
  constructor(private prisma: PrismaService) {}

  async getBalance(userId: string) {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) throw new NotFoundException('Portefeuille non trouvé');
    return { balance: wallet.balance, currency: 'Ar' };
  }

  // Somme des dépôts déjà effectués aujourd'hui (00h00 → maintenant)
  private async getTodayDepositTotal(walletId: string): Promise<number> {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const result = await this.prisma.transaction.aggregate({
      where: {
        walletId,
        type: 'DEPOSIT',
        status: 'SUCCESS',
        createdAt: { gte: startOfDay },
      },
      _sum: { amount: true },
    });

    return result._sum.amount || 0;
  }

  async deposit(userId: string, dto: DepositDto) {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) throw new NotFoundException('Portefeuille non trouvé');

    const todayTotal = await this.getTodayDepositTotal(wallet.id);
    if (todayTotal + dto.amount > DAILY_DEPOSIT_LIMIT) {
      const remaining = Math.max(0, DAILY_DEPOSIT_LIMIT - todayTotal);
      throw new BadRequestException(
        remaining > 0
          ? `Limite journalière atteinte. Il vous reste ${remaining} Ar de dépôt possible aujourd'hui.`
          : 'Limite journalière de dépôt (20 000 Ar) déjà atteinte.',
      );
    }

    const [updatedWallet, transaction] = await this.prisma.$transaction([
      this.prisma.wallet.update({
        where: { userId },
        data: { balance: { increment: dto.amount } },
      }),
      this.prisma.transaction.create({
        data: {
          walletId: wallet.id,
          type: 'DEPOSIT',
          amount: dto.amount,
          description: `Dépôt via ${dto.operator}`,
          status: 'SUCCESS',
          metadata: { operator: dto.operator, timestamp: new Date().toISOString() },
        },
      }),
    ]);

    return {
      message: 'Dépôt effectué avec succès',
      newBalance: updatedWallet.balance,
      transaction,
    };
  }

  // ✅ AJOUTER CETTE MÉTHODE
  /**
   * Payer depuis le portefeuille d'un utilisateur
   * @param userId - ID de l'utilisateur
   * @param amount - Montant à débiter
   * @param description - Description de la transaction
   * @throws BadRequestException si le solde est insuffisant
   */
  async payFromWallet(userId: string, amount: number, description: string) {
    if (amount <= 0) {
      throw new BadRequestException('Le montant doit être supérieur à 0');
    }

    // Récupérer le wallet de l'utilisateur
    const wallet = await this.prisma.wallet.findUnique({
      where: { userId },
    });

    if (!wallet) {
      throw new BadRequestException('Portefeuille non trouvé');
    }

    if (wallet.balance < amount) {
      throw new BadRequestException('Solde insuffisant');
    }

    // Effectuer le débit
    const [updatedWallet, transaction] = await this.prisma.$transaction([
      this.prisma.wallet.update({
        where: { userId },
        data: {
          balance: {
            decrement: amount,
          },
        },
      }),
      this.prisma.transaction.create({
        data: {
          walletId: wallet.id,
          type: 'PAYMENT',
          amount: amount,
          description: description || `Paiement de ${amount} Ar`,
          status: 'SUCCESS',
          metadata: {
            paymentType: 'WALLET',
            description: description,
            timestamp: new Date().toISOString(),
          },
        },
      }),
    ]);

    return {
      message: 'Paiement effectué avec succès',
      newBalance: updatedWallet.balance,
      transaction,
    };
  }

  async payTicket(userId: string, ticketId: string) {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) throw new NotFoundException('Portefeuille non trouvé');

    const ticket = await this.prisma.ticket.findUnique({
      where: { id: ticketId },
      include: { queue: { include: { service: true } } },
    });
    if (!ticket) throw new NotFoundException('Ticket non trouvé');

    const price = ticket.queue.service.ticketPrice;

    const [updatedWallet, transaction] = await this.prisma.$transaction(async (tx) => {
      const freshWallet = await tx.wallet.findUnique({ where: { userId } });
      if (!freshWallet || freshWallet.balance < price) {
        throw new BadRequestException('Solde insuffisant');
      }

      const w = await tx.wallet.update({
        where: { userId },
        data: { balance: { decrement: price } },
      });

      const t = await tx.transaction.create({
        data: {
          walletId: wallet.id,
          type: 'PAYMENT',
          amount: price,
          description: `Paiement du ticket ${ticket.number}`,
          status: 'SUCCESS',
          metadata: {
            ticketId: ticket.id,
            queueId: ticket.queueId,
            serviceName: ticket.queue.service.name,
          },
        },
      });

      return [w, t];
    });

    return {
      message: 'Paiement effectué avec succès',
      newBalance: updatedWallet.balance,
      transaction,
    };
  }

  async getTransactions(userId: string) {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) throw new NotFoundException('Portefeuille non trouvé');

    return this.prisma.transaction.findMany({
      where: { walletId: wallet.id },
      orderBy: { createdAt: 'desc' },
    });
  }
}