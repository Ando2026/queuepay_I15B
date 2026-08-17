import { Controller, Get, UseGuards, Delete, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { QueuesService } from '../queues/queues.service';

@ApiTags('admin')
@Controller('admin')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class AdminController {
  constructor(
    private adminService: AdminService,
    private queuesService: QueuesService,
  ) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Obtenir les statistiques du tableau de bord' })
  @ApiResponse({ status: 200, description: 'Statistiques obtenues' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  async getDashboard() {
    return this.adminService.getDashboardStats();
  }

  @Delete('services/:id')
  @ApiOperation({ summary: "Supprimer un service" })
  @ApiResponse({ status: 200, description: 'Service supprimé' })
  @ApiResponse({ status: 404, description: 'Service non trouvé' })
  @ApiResponse({ status: 400, description: 'Service a des tickets actifs' })
  async deleteService(@Param('id') id: string) {
    return this.queuesService.deleteService(id);
  }

  @Delete('queues/:id')
  @ApiOperation({ summary: "Supprimer une file" })
  @ApiResponse({ status: 200, description: 'File supprimée' })
  @ApiResponse({ status: 404, description: 'File non trouvée' })
  @ApiResponse({ status: 400, description: 'File a des tickets actifs' })
  async deleteQueue(@Param('id') id: string) {
    return this.queuesService.deleteQueue(id);
  }
}