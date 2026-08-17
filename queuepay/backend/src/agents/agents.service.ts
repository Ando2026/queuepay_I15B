import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AgentsService {
  constructor(private prisma: PrismaService) {}

  // ==========================================
  // CRÉER UN AGENT
  // ==========================================
  async create(data: {
    firstName: string;
    lastName: string;
    phone: string;
    password: string;
    guichetNom: string;
    guichetNumero: number;
    horaires?: any;
  }) {
    // Vérifier si le téléphone existe déjà
    const existingUser = await this.prisma.user.findUnique({
      where: { phone: data.phone },
    });

    if (existingUser) {
      throw new ConflictException('Ce numéro de téléphone est déjà utilisé');
    }

    // Hasher le mot de passe
    const hashedPassword = await bcrypt.hash(data.password, 10);

    // Créer l'utilisateur avec le rôle AGENT
    const user = await this.prisma.user.create({
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        password: hashedPassword,
        role: 'AGENT',
        isVerified: true,
      },
    });

    // Créer l'agent lié à l'utilisateur
    const agent = await this.prisma.agent.create({
      data: {
        userId: user.id,
        guichetNom: data.guichetNom,
        guichetNumero: data.guichetNumero,
        horaires: data.horaires || null,
        isActive: true,
      },
      include: {
        user: true,
      },
    });

    return agent;
  }

  // ==========================================
  // LISTER TOUS LES AGENTS
  // ==========================================
  async findAll() {
    return this.prisma.agent.findMany({
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
            email: true,
          },
        },
        queues: {
          select: {
            id: true,
            name: true,
            service: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });
  }

  // ==========================================
  // TROUVER UN AGENT PAR ID
  // ==========================================
  async findOne(id: string) {
    const agent = await this.prisma.agent.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
            email: true,
          },
        },
        queues: true,
      },
    });

    if (!agent) {
      throw new NotFoundException('Agent non trouvé');
    }

    return agent;
  }

  // ==========================================
  // TROUVER UN AGENT PAR USER ID
  // ==========================================
  async findByUserId(userId: string) {
    const agent = await this.prisma.agent.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
        queues: true,
      },
    });

    if (!agent) {
      throw new NotFoundException('Agent non trouvé');
    }

    return agent;
  }

  // ==========================================
  // MODIFIER UN AGENT
  // ==========================================
  async update(id: string, data: {
    guichetNom?: string;
    guichetNumero?: number;
    horaires?: any;
    isActive?: boolean;
  }) {
    const agent = await this.prisma.agent.findUnique({
      where: { id },
    });

    if (!agent) {
      throw new NotFoundException('Agent non trouvé');
    }

    return this.prisma.agent.update({
      where: { id },
      data: {
        guichetNom: data.guichetNom,
        guichetNumero: data.guichetNumero,
        horaires: data.horaires,
        isActive: data.isActive,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
      },
    });
  }

  // ==========================================
  // SUPPRIMER UN AGENT
  // ==========================================
  async remove(id: string) {
    const agent = await this.prisma.agent.findUnique({
      where: { id },
    });

    if (!agent) {
      throw new NotFoundException('Agent non trouvé');
    }

    // Supprimer l'agent puis l'utilisateur associé
    await this.prisma.agent.delete({
      where: { id },
    });

    await this.prisma.user.delete({
      where: { id: agent.userId },
    });

    return { message: 'Agent supprimé avec succès' };
  }

  // ==========================================
  // ASSIGNER UNE FILE À UN AGENT
  // ==========================================
  async assignQueue(agentId: string, queueId: string) {
    const agent = await this.prisma.agent.findUnique({
      where: { id: agentId },
    });

    if (!agent) {
      throw new NotFoundException('Agent non trouvé');
    }

    const queue = await this.prisma.queue.findUnique({
      where: { id: queueId },
    });

    if (!queue) {
      throw new NotFoundException('File non trouvée');
    }

    return this.prisma.queue.update({
      where: { id: queueId },
      data: { agentId },
    });
  }
}