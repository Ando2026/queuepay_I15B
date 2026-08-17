import { Controller, Post, Body, Get, Param, Patch, Delete, UseGuards, Request, NotFoundException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AgentsService } from './agents.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('agents')
@Controller('agents')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class AgentsController {
  constructor(private agentsService: AgentsService) {}

  @Post()
  @ApiOperation({ summary: 'Créer un agent' })
  @ApiResponse({ status: 201, description: 'Agent créé avec succès' })
  async create(@Body() body: any) {
    return this.agentsService.create(body);
  }

  @Get()
  @ApiOperation({ summary: 'Lister tous les agents' })
  @ApiResponse({ status: 200, description: 'Liste des agents' })
  async findAll() {
    return this.agentsService.findAll();
  }

  @Get('me')
  @ApiOperation({ summary: 'Obtenir le profil de l\'agent connecté' })
  @ApiResponse({ status: 200, description: 'Agent trouvé' })
  @ApiResponse({ status: 404, description: 'Agent non trouvé' })
  async getMyProfile(@Request() req) {
    const agent = await this.agentsService.findByUserId(req.user.id);
    if (!agent) {
      throw new NotFoundException('Agent non trouvé');
    }
    return agent;
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtenir un agent par ID' })
  @ApiResponse({ status: 200, description: 'Agent trouvé' })
  @ApiResponse({ status: 404, description: 'Agent non trouvé' })
  async findOne(@Param('id') id: string) {
    return this.agentsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Modifier un agent' })
  @ApiResponse({ status: 200, description: 'Agent modifié' })
  @ApiResponse({ status: 404, description: 'Agent non trouvé' })
  async update(@Param('id') id: string, @Body() body: any) {
    return this.agentsService.update(id, body);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Supprimer un agent' })
  @ApiResponse({ status: 200, description: 'Agent supprimé' })
  @ApiResponse({ status: 404, description: 'Agent non trouvé' })
  async remove(@Param('id') id: string) {
    return this.agentsService.remove(id);
  }

  @Post(':agentId/assign/:queueId')
  @ApiOperation({ summary: 'Assigner une file à un agent' })
  @ApiResponse({ status: 200, description: 'File assignée' })
  async assignQueue(
    @Param('agentId') agentId: string,
    @Param('queueId') queueId: string,
  ) {
    return this.agentsService.assignQueue(agentId, queueId);
  }
}