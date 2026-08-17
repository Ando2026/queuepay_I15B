import { Controller, Post, Body, Get, Param, Patch, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { QueuesService } from './queues.service';
import { CreateQueueDto } from './dto/create-queue.dto';
import { TakeTicketDto } from './dto/take-ticket.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('queues')
@Controller('queues')
export class QueuesController {
  constructor(private queuesService: QueuesService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Obtenir toutes les files d\'attente' })
  @ApiResponse({ status: 200, description: 'Liste des files' })
  async findAll() {
    return this.queuesService.findAll();
  }

  @Get('all-tickets')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Obtenir tous les tickets' })
  @ApiResponse({ status: 200, description: 'Liste des tickets' })
  async findAllTickets() {
    return this.queuesService.findAllTickets();
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Créer une nouvelle file d\'attente' })
  @ApiResponse({ status: 201, description: 'File créée avec succès' })
  @ApiResponse({ status: 404, description: 'Service non trouvé' })
  async create(@Body() dto: CreateQueueDto) {
    return this.queuesService.create(dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtenir une file avec ses tickets' })
  @ApiResponse({ status: 200, description: 'File trouvée' })
  @ApiResponse({ status: 404, description: 'File non trouvée' })
  @ApiParam({ name: 'id', description: 'ID de la file' })
  async getQueue(@Param('id') id: string) {
    return this.queuesService.getQueueWithTickets(id);
  }

  @Get(':id/ticket/current')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Obtenir le ticket actif du client connecté dans cette file' })
  @ApiResponse({ status: 200, description: 'Ticket actif trouvé' })
  @ApiResponse({ status: 404, description: 'Aucun ticket actif' })
  @ApiParam({ name: 'id', description: 'ID de la file' })
  async getCurrentTicket(@Param('id') queueId: string, @Request() req) {
    return this.queuesService.getCurrentTicket(queueId, req.user.id);
  }

  // ==========================================
  // PRENDRE UN TICKET — accepte désormais le mode de paiement
  // ==========================================
  @Post(':id/ticket')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Prendre un ticket dans une file (paiement optionnel par portefeuille)' })
  @ApiResponse({ status: 201, description: 'Ticket pris avec succès' })
  @ApiResponse({ status: 400, description: 'File pleine, fermée, ticket déjà actif, ou solde insuffisant' })
  @ApiResponse({ status: 404, description: 'File non trouvée' })
  @ApiParam({ name: 'id', description: 'ID de la file' })
  async takeTicket(@Param('id') queueId: string, @Request() req, @Body() dto: TakeTicketDto) {
    return this.queuesService.takeTicket(queueId, req.user.id, dto.paymentMethod || 'EXTERNAL');
  }

  @Post(':id/call-next')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Appeler le prochain ticket' })
  @ApiResponse({ status: 200, description: 'Ticket appelé' })
  @ApiResponse({ status: 400, description: 'Aucun ticket en attente' })
  @ApiResponse({ status: 404, description: 'File non trouvée' })
  @ApiParam({ name: 'id', description: 'ID de la file' })
  async callNextTicket(@Param('id') queueId: string) {
    return this.queuesService.callNextTicket(queueId);
  }

  @Post('ticket/:ticketId/serve')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Marquer un ticket comme servi' })
  @ApiResponse({ status: 200, description: 'Ticket servi' })
  @ApiResponse({ status: 400, description: 'Ticket non appelé' })
  @ApiResponse({ status: 404, description: 'Ticket non trouvé' })
  @ApiParam({ name: 'ticketId', description: 'ID du ticket' })
  async serveTicket(@Param('ticketId') ticketId: string) {
    return this.queuesService.serveTicket(ticketId);
  }

  @Get('ticket/:ticketId/position')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Obtenir la position d\'un ticket' })
  @ApiResponse({ status: 200, description: 'Position obtenue' })
  @ApiResponse({ status: 404, description: 'Ticket non trouvé' })
  @ApiParam({ name: 'ticketId', description: 'ID du ticket' })
  async getTicketPosition(@Param('ticketId') ticketId: string) {
    return this.queuesService.getTicketPosition(ticketId);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Activer ou désactiver une file' })
  @ApiResponse({ status: 200, description: 'File mise à jour' })
  @ApiResponse({ status: 404, description: 'File non trouvée' })
  @ApiParam({ name: 'id', description: 'ID de la file' })
  async toggle(@Param('id') id: string, @Body('isActive') isActive: boolean) {
    return this.queuesService.toggle(id, isActive);
  }
}