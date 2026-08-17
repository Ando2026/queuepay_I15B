import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SearchServiceDto } from './dto/search-service.dto';
import { ServiceResponseDto } from './dto/service-response.dto';

@Injectable()
export class ServicesService {
  constructor(private prisma: PrismaService) {}

  // ==========================================
  // RECHERCHER DES SERVICES
  // ==========================================
  async search(dto: SearchServiceDto): Promise<ServiceResponseDto[]> {
    const { query, category, city } = dto;

    const services = await this.prisma.service.findMany({
      where: {
        isActive: true,
        ...(query && {
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { entityName: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
          ],
        }),
        ...(category && { category: { contains: category, mode: 'insensitive' } }),
        ...(city && { city: { contains: city, mode: 'insensitive' } }),
      },
      include: {
        queues: {
          where: { isActive: true },
          include: {
            tickets: {
              where: { status: { in: ['WAITING', 'CALLED'] } },
            },
          },
        },
      },
    });

    return services.map((service) => {
      const totalWaiting = service.queues.reduce(
        (acc, queue) => acc + queue.tickets.length,
        0,
      );
      const avgWait = service.queues.reduce(
        (acc, queue) => acc + (queue.estimatedWait || 0),
        0,
      ) / (service.queues.length || 1);

      return {
        id: service.id,
        name: service.name,
        description: service.description || '',
        category: service.category,
        city: service.city,
        address: service.address || '',
        entityName: service.entityName,
        ticketPrice: service.ticketPrice,
        estimatedWait: Math.round(avgWait),
        queueCount: totalWaiting,
      };
    });
  }

  // ==========================================
  // CRÉER UN SERVICE
  // ==========================================
  async create(data: any) {
    return this.prisma.service.create({
      data: {
        name: data.name,
        description: data.description || '',
        category: data.category,
        city: data.city,
        entityName: data.entityName,
        ticketPrice: data.ticketPrice || 0,
        isActive: true,
      },
    });
  }

  // ==========================================
  // ACTIVER/DÉSACTIVER UN SERVICE
  // ==========================================
  async toggle(id: string, isActive: boolean) {
    const service = await this.prisma.service.findUnique({
      where: { id },
    });

    if (!service) {
      throw new NotFoundException('Service non trouvé');
    }

    return this.prisma.service.update({
      where: { id },
      data: { isActive },
    });
  }
}