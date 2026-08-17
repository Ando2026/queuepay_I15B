// backend/src/queues/tickets.controller.ts
import { Controller, Get, UseGuards, Request, Post, Param, Body, Delete } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { QueuesService } from './queues.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('tickets')
@Controller('tickets')
export class TicketsController {
  constructor(private queuesService: QueuesService) {}

  @Get('active')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: "Obtenir le ticket actif de l'utilisateur connecté" })
  async getActive(@Request() req) {
    return this.queuesService.getActiveTicketForUser(req.user.id);
  }

  @Get('history')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: "Obtenir l'historique des tickets terminés" })
  async getHistory(@Request() req) {
    return this.queuesService.getUserHistory(req.user.id);
  }

  // ✅ ANNULER UN TICKET
  @Post(':id/cancel')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: "Annuler son ticket" })
  async cancelTicket(@Param('id') id: string, @Request() req) {
    return this.queuesService.cancelTicket(id, req.user.id);
  }

  // ✅ REPORTER UN TICKET
  @Post(':id/postpone')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: "Reporter son ticket" })
  async postponeTicket(@Param('id') id: string, @Request() req) {
    return this.queuesService.postponeTicket(id, req.user.id);
  }
}