import { Controller, Get, Post, Body, Query, Patch, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { ServicesService } from './services.service';
import { SearchServiceDto } from './dto/search-service.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('services')
@Controller('services')
export class ServicesController {
  constructor(private servicesService: ServicesService) {}

  @Get('search')
  @ApiOperation({ summary: 'Rechercher des services' })
  @ApiResponse({ status: 200, description: 'Liste des services trouvés' })
  @ApiQuery({ name: 'query', required: false, description: 'Mot-clé de recherche' })
  @ApiQuery({ name: 'category', required: false, description: 'Catégorie du service' })
  @ApiQuery({ name: 'city', required: false, description: 'Ville' })
  async search(@Query() dto: SearchServiceDto) {
    return this.servicesService.search(dto);
  }

  // ==========================================
  // CRÉER UN SERVICE
  // ==========================================
  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Créer un nouveau service' })
  @ApiResponse({ status: 201, description: 'Service créé avec succès' })
  @ApiResponse({ status: 400, description: 'Données invalides' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  async create(@Body() body: any) {
    return this.servicesService.create(body);
  }

  // ==========================================
  // ACTIVER/DÉSACTIVER UN SERVICE
  // ==========================================
  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Activer ou désactiver un service' })
  @ApiResponse({ status: 200, description: 'Service mis à jour' })
  @ApiResponse({ status: 404, description: 'Service non trouvé' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  async toggle(@Param('id') id: string, @Body('isActive') isActive: boolean) {
    return this.servicesService.toggle(id, isActive);
  }
}