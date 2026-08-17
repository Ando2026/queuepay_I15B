import { Controller, Get, Post, Body, Param, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { WalletService } from './wallet.service';
import { DepositDto } from './dto/deposit.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('wallet')
@Controller('wallet')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class WalletController {
  constructor(private walletService: WalletService) {}

  @Get('balance')
  @ApiOperation({ summary: 'Obtenir le solde du portefeuille' })
  @ApiResponse({ status: 200, description: 'Solde obtenu' })
  @ApiResponse({ status: 404, description: 'Portefeuille non trouvé' })
  async getBalance(@Request() req) {
    return this.walletService.getBalance(req.user.id);
  }

  @Post('deposit')
  @ApiOperation({ summary: 'Déposer de l\'argent dans le portefeuille' })
  @ApiResponse({ status: 200, description: 'Dépôt effectué' })
  @ApiResponse({ status: 400, description: 'Montant invalide' })
  @ApiResponse({ status: 404, description: 'Portefeuille non trouvé' })
  async deposit(@Request() req, @Body() dto: DepositDto) {
    return this.walletService.deposit(req.user.id, dto);
  }

  @Post('pay/:ticketId')
  @ApiOperation({ summary: 'Payer un ticket avec le portefeuille' })
  @ApiResponse({ status: 200, description: 'Paiement effectué' })
  @ApiResponse({ status: 400, description: 'Solde insuffisant' })
  @ApiResponse({ status: 404, description: 'Ticket ou portefeuille non trouvé' })
  @ApiParam({ name: 'ticketId', description: 'ID du ticket' })
  async payTicket(@Request() req, @Param('ticketId') ticketId: string) {
    return this.walletService.payTicket(req.user.id, ticketId);
  }

  @Get('transactions')
  @ApiOperation({ summary: 'Obtenir l\'historique des transactions' })
  @ApiResponse({ status: 200, description: 'Historique obtenu' })
  @ApiResponse({ status: 404, description: 'Portefeuille non trouvé' })
  async getTransactions(@Request() req) {
    return this.walletService.getTransactions(req.user.id);
  }
}