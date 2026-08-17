import { Injectable, NotFoundException, BadRequestException, Inject, forwardRef } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateQueueDto } from './dto/create-queue.dto';
import { QueueGateway } from './queue.gateway';
import { WalletService } from '../wallet/wallet.service';

@Injectable()
export class QueuesService {
  private readonly ALMOST_CALLED_THRESHOLD = 3;

  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => QueueGateway))
    private queueGateway: QueueGateway,
    private walletService: WalletService,
  ) {}

  // ==========================================
  // OBTENIR TOUTES LES FILES
  // ==========================================
  async findAll() {
    return this.prisma.queue.findMany({
      include: {
        service: true,
        agent: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        tickets: {
          where: { status: { in: ['WAITING', 'CALLED'] } },
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                phone: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ==========================================
  // OBTENIR TOUS LES TICKETS
  // ==========================================
  async findAllTickets() {
    return this.prisma.ticket.findMany({
      include: {
        queue: {
          include: {
            service: true,
          },
        },
        user: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ==========================================
  // CRÉER UNE FILE
  // ==========================================
  async create(dto: CreateQueueDto) {
    const service = await this.prisma.service.findUnique({
      where: { id: dto.serviceId },
    });

    if (!service) {
      throw new NotFoundException('Service non trouvé');
    }

    return this.prisma.queue.create({
      data: {
        serviceId: dto.serviceId,
        name: dto.name || 'File principale',
        capacity: dto.capacity || 50,
        priority: dto.priority as any || 'STANDARD',
        isActive: true,
        currentPosition: 0,
        agentId: dto.agentId,
      },
    });
  }

  // ==========================================
  // OBTENIR UNE FILE AVEC SES TICKETS
  // ==========================================
  async getQueueWithTickets(queueId: string) {
    const queue = await this.prisma.queue.findUnique({
      where: { id: queueId },
      include: {
        service: true,
        agent: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        tickets: {
          where: { status: { in: ['WAITING', 'CALLED'] } },
          orderBy: { number: 'asc' },
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                phone: true,
              },
            },
          },
        },
      },
    });

    if (!queue) {
      throw new NotFoundException("File d'attente non trouvée");
    }

    return queue;
  }

  // ==========================================
  // OBTENIR LE TICKET ACTIF DE L'UTILISATEUR CONNECTÉ DANS CETTE FILE PRÉCISE
  // ==========================================
  async getCurrentTicket(queueId: string, userId: string) {
    const ticket = await this.prisma.ticket.findFirst({
      where: {
        queueId,
        userId,
        status: { in: ['WAITING', 'CALLED'] },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!ticket) {
      throw new NotFoundException('Aucun ticket actif dans cette file');
    }

    return ticket;
  }

  // ==========================================
  // OBTENIR LE TICKET ACTIF DE L'UTILISATEUR, TOUTES FILES CONFONDUES
  // ==========================================
  async getActiveTicketForUser(userId: string) {
    const ticket = await this.prisma.ticket.findFirst({
      where: {
        userId,
        status: { in: ['WAITING', 'CALLED'] },
      },
      include: {
        queue: {
          include: {
            service: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!ticket) {
      throw new NotFoundException('Aucun ticket actif');
    }

    return {
      id: ticket.id,
      number: ticket.number,
      position: ticket.position,
      status: ticket.status,
      queueId: ticket.queueId,
      queueName: ticket.queue.name,
      entityName: ticket.queue.service.entityName,
      queue: {
        name: ticket.queue.name,
        service: { entityName: ticket.queue.service.entityName },
      },
    };
  }

  // ==========================================
  // PRENDRE UN TICKET AVEC NOTIFICATION
  // ==========================================
  async takeTicket(
    queueId: string,
    userId: string,
    paymentMethod: 'WALLET' | 'EXTERNAL' = 'EXTERNAL',
  ) {
    const queue = await this.prisma.queue.findUnique({
      where: { id: queueId },
      include: {
        service: true,
        tickets: {
          where: { status: { in: ['WAITING', 'CALLED'] } },
        },
      },
    });

    if (!queue) {
      throw new NotFoundException("File d'attente non trouvée");
    }

    if (!queue.isActive) {
      throw new BadRequestException('Cette file est fermée');
    }

    const anyActiveTicket = await this.prisma.ticket.findFirst({
      where: {
        userId,
        status: { in: ['WAITING', 'CALLED'] },
      },
      include: { queue: true },
    });

    if (anyActiveTicket) {
      const sameQueue = anyActiveTicket.queueId === queueId;
      throw new BadRequestException(
        sameQueue
          ? `Vous avez déjà un ticket actif dans cette file (#${anyActiveTicket.number}). Terminez-le avant d'en prendre un nouveau.`
          : `Vous avez déjà un ticket actif (#${anyActiveTicket.number}) dans "${anyActiveTicket.queue.name}". Terminez-le avant d'en prendre un nouveau ailleurs.`,
      );
    }

    if (queue.tickets.length >= queue.capacity) {
      throw new BadRequestException('La file est pleine');
    }

    const price = queue.service.ticketPrice || 0;

    if (paymentMethod === 'WALLET' && price > 0) {
      await this.walletService.payFromWallet(
        userId,
        price,
        `Ticket ${queue.name} — ${queue.service.name}`,
      );
    }

    const lastTicket = await this.prisma.ticket.findFirst({
      where: { queueId },
      orderBy: { number: 'desc' },
    });

    const nextNumber = lastTicket ? lastTicket.number + 1 : 1;
    const position = queue.tickets.length + 1;

    const ticket = await this.prisma.ticket.create({
      data: {
        queueId,
        userId,
        number: nextNumber,
        position,
        status: 'WAITING',
        estimatedCallTime: new Date(Date.now() + position * 5 * 60 * 1000),
        qrCode: `TICKET-${queueId}-${nextNumber}`,
      },
    });

    await this.prisma.queue.update({
      where: { id: queueId },
      data: { currentPosition: position },
    });

    await this.queueGateway.sendQueueUpdate(queueId);

    return ticket;
  }

  // ==========================================
  // APPELER LE PROCHAIN TICKET AVEC NOTIFICATION
  // ==========================================
  async callNextTicket(queueId: string) {
    const queue = await this.prisma.queue.findUnique({
      where: { id: queueId },
      include: {
        tickets: {
          where: { status: 'WAITING' },
          orderBy: { position: 'asc' },
        },
      },
    });

    if (!queue) {
      throw new NotFoundException("File d'attente non trouvée");
    }

    const nextTicket = queue.tickets[0];
    if (!nextTicket) {
      throw new BadRequestException('Aucun ticket en attente');
    }

    const updatedTicket = await this.prisma.ticket.update({
      where: { id: nextTicket.id },
      data: {
        status: 'CALLED',
        calledAt: new Date(),
      },
    });

    await this.queueGateway.notifyClient(
      updatedTicket.id,
      queueId,
      updatedTicket.userId,
      updatedTicket.number,
    );

    await this.queueGateway.sendQueueUpdate(queueId);

    const remainingWaiting = queue.tickets.slice(1);
    for (
      let i = 0;
      i < remainingWaiting.length && i < this.ALMOST_CALLED_THRESHOLD;
      i++
    ) {
      const t = remainingWaiting[i];
      if (!t.notifiedAt) {
        const dynamicPosition = i + 1;
        await this.queueGateway.notifyAlmostCalled(
          t.id,
          queueId,
          t.userId,
          t.number,
          dynamicPosition,
        );
        await this.prisma.ticket.update({
          where: { id: t.id },
          data: { notifiedAt: new Date() },
        });
      }
    }

    return updatedTicket;
  }

  // ==========================================
  // SERVIR UN TICKET
  // ==========================================
  async serveTicket(ticketId: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id: ticketId },
    });

    if (!ticket) {
      throw new NotFoundException('Ticket non trouvé');
    }

    if (ticket.status !== 'CALLED') {
      throw new BadRequestException("Ce ticket n'a pas été appelé");
    }

    const updatedTicket = await this.prisma.ticket.update({
      where: { id: ticketId },
      data: {
        status: 'SERVED',
        servedAt: new Date(),
      },
    });

    await this.queueGateway.sendQueueUpdate(ticket.queueId);

    return updatedTicket;
  }

  // ==========================================
  // POSITION D'UN TICKET
  // ==========================================
  async getTicketPosition(ticketId: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        queue: {
          include: {
            tickets: {
              where: { status: 'WAITING' },
              orderBy: { position: 'asc' },
            },
          },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException('Ticket non trouvé');
    }

    const position = ticket.queue.tickets.findIndex(t => t.id === ticketId) + 1;

    return {
      ticketId: ticket.id,
      number: ticket.number,
      position,
      totalWaiting: ticket.queue.tickets.length,
      estimatedWait: position * 5,
    };
  }

  // ==========================================
  // ACTIVER/DÉSACTIVER UNE FILE
  // ==========================================
  async toggle(id: string, isActive: boolean) {
    const queue = await this.prisma.queue.findUnique({
      where: { id },
    });

    if (!queue) {
      throw new NotFoundException("File d'attente non trouvée");
    }

    const updatedQueue = await this.prisma.queue.update({
      where: { id },
      data: { isActive },
    });

    await this.queueGateway.sendQueueUpdate(id);

    return updatedQueue;
  }

  // ==========================================
  // OBTENIR L'HISTORIQUE DES TICKETS D'UN UTILISATEUR
  // ==========================================
  async getUserHistory(userId: string) {
    const tickets = await this.prisma.ticket.findMany({
      where: {
        userId,
        status: { 
          in: ['SERVED', 'CANCELLED', 'NO_SHOW'] 
        },
      },
      include: {
        queue: {
          include: { 
            service: true 
          },
        },
      },
      orderBy: { 
        updatedAt: 'desc' 
      },
      take: 50,
    });

    const STATUS_MAP: Record<string, string> = {
      SERVED: 'served',
      CANCELLED: 'cancelled',
      NO_SHOW: 'expired',
    };

    return tickets.map((ticket) => ({
      id: ticket.id,
      number: ticket.number,
      queueName: ticket.queue.name,
      entityName: ticket.queue.service.entityName,
      status: STATUS_MAP[ticket.status] || 'expired',
      date: (ticket.servedAt || ticket.updatedAt || ticket.createdAt).toISOString(),
      price: ticket.queue.service.ticketPrice || undefined,
    }));
  }

  // ==========================================
  // ANNULER UN TICKET (par le client)
  // ==========================================
  async cancelTicket(ticketId: string, userId: string) {
    const ticket = await this.prisma.ticket.findFirst({
      where: {
        id: ticketId,
        userId,
        status: { in: ['WAITING', 'CALLED'] },
      },
    });

    if (!ticket) {
      throw new NotFoundException('Ticket non trouvé ou déjà terminé');
    }

    const updatedTicket = await this.prisma.ticket.update({
      where: { id: ticketId },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
      },
    });

    await this.queueGateway.sendQueueUpdate(ticket.queueId);

    return updatedTicket;
  }

  // ==========================================
  // REPORTER UN TICKET (client) - VERSION CORRIGÉE
  // ==========================================
  async postponeTicket(ticketId: string, userId: string) {
    // 1. Vérifier que le ticket existe et appartient à l'utilisateur
    const ticket = await this.prisma.ticket.findFirst({
      where: {
        id: ticketId,
        userId,
        status: 'WAITING',
      },
    });

    if (!ticket) {
      throw new NotFoundException('Ticket non trouvé ou déjà appelé');
    }

    const currentPosition = ticket.position;
    const queueId = ticket.queueId;

    // 2. Récupérer tous les tickets en attente de la même file
    const waitingTickets = await this.prisma.ticket.findMany({
      where: {
        queueId,
        status: 'WAITING',
      },
      orderBy: {
        position: 'asc',
      },
    });

    // 3. Calculer la nouvelle position
    let newPosition: number;
    const totalWaiting = waitingTickets.length;

    if (currentPosition <= 5) {
      // Si le ticket est dans les 5 premiers → on le met à la fin
      newPosition = totalWaiting;
    } else {
      // Sinon on le décale de 5 positions (mais pas au-delà de la dernière position)
      newPosition = Math.min(currentPosition + 5, totalWaiting);
    }

    // 4. Réorganiser les positions des autres tickets
    if (newPosition > currentPosition) {
      for (const t of waitingTickets) {
        if (t.id !== ticketId && t.position > currentPosition && t.position <= newPosition) {
          await this.prisma.ticket.update({
            where: { id: t.id },
            data: { position: t.position - 1 },
          });
        }
      }
    }

    // 5. Mettre à jour le ticket reporté
    const updatedTicket = await this.prisma.ticket.update({
      where: { id: ticketId },
      data: {
        position: newPosition,
        estimatedCallTime: new Date(Date.now() + (newPosition - 1) * 5 * 60 * 1000),
      },
    });

    // 6. Mettre à jour la file en temps réel
    await this.queueGateway.sendQueueUpdate(queueId);

    // 7. Retourner le résultat
    return {
      message: `Ticket reporté en position ${newPosition}`,
      newPosition: updatedTicket.position,
      estimatedCallTime: updatedTicket.estimatedCallTime,
    };
  }

  // ==========================================
  // SUPPRIMER UN SERVICE (admin)
  // ==========================================
  async deleteService(serviceId: string) {
    const service = await this.prisma.service.findUnique({
      where: { id: serviceId },
      include: {
        queues: {
          include: {
            tickets: true,
          },
        },
      },
    });

    if (!service) {
      throw new NotFoundException('Service non trouvé');
    }

    const hasActiveTickets = service.queues.some(q => 
      q.tickets.some(t => t.status === 'WAITING' || t.status === 'CALLED')
    );

    if (hasActiveTickets) {
      throw new BadRequestException('Impossible de supprimer ce service car il a des tickets actifs');
    }

    return this.prisma.service.delete({
      where: { id: serviceId },
    });
  }

  // ==========================================
  // SUPPRIMER UNE FILE (admin)
  // ==========================================
  async deleteQueue(queueId: string) {
    const queue = await this.prisma.queue.findUnique({
      where: { id: queueId },
      include: {
        tickets: true,
      },
    });

    if (!queue) {
      throw new NotFoundException('File non trouvée');
    }

    const hasActiveTickets = queue.tickets.some(
      t => t.status === 'WAITING' || t.status === 'CALLED'
    );

    if (hasActiveTickets) {
      throw new BadRequestException('Impossible de supprimer cette file car elle a des tickets actifs');
    }

    await this.prisma.queue.delete({
      where: { id: queueId },
    });

    return { message: 'File supprimée avec succès' };
  }
}