import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { QueuesService } from './queues.service';
import { Logger, Inject, forwardRef } from '@nestjs/common';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
  namespace: '/queue',
})
export class QueueGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(QueueGateway.name);

  constructor(
    @Inject(forwardRef(() => QueuesService))
    private queuesService: QueuesService,
  ) {}

  // ==========================================
  // CONNEXION D'UN CLIENT
  // ==========================================
  async handleConnection(client: Socket) {
    this.logger.log(`Client connecté: ${client.id}`);
  }

  // ==========================================
  // DÉCONNEXION D'UN CLIENT
  // ==========================================
  async handleDisconnect(client: Socket) {
    this.logger.log(`Client déconnecté: ${client.id}`);
  }

  // ==========================================
  // REJOINDRE SA ROOM PERSONNELLE (fiable peu importe l'écran affiché)
  // ==========================================
  @SubscribeMessage('join-user')
  handleJoinUser(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { userId: string },
  ) {
    if (!payload?.userId) {
      this.logger.warn(`join-user reçu sans userId depuis ${client.id}`);
      return;
    }
    client.join(`user-${payload.userId}`);
    this.logger.log(`Client ${client.id} → room user-${payload.userId}`);
  }

  // ==========================================
  // REJOINDRE UNE FILE
  // ==========================================
  @SubscribeMessage('join-queue')
  async handleJoinQueue(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { queueId: string },
  ) {
    const { queueId } = payload;
    if (!queueId) return;
    client.join(`queue-${queueId}`);
    this.logger.log(`Client ${client.id} a rejoint la file ${queueId}`);

    // Envoyer immédiatement l'état actuel de la file au nouvel arrivant
    await this.sendQueueUpdate(queueId);
  }

  // ==========================================
  // QUITTER UNE FILE
  // ==========================================
  @SubscribeMessage('leave-queue')
  async handleLeaveQueue(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { queueId: string },
  ) {
    const { queueId } = payload;
    if (!queueId) return;
    client.leave(`queue-${queueId}`);
    this.logger.log(`Client ${client.id} a quitté la file ${queueId}`);
  }

  // ==========================================
  // METTRE À JOUR LA FILE (appelé après chaque action)
  // Inclut désormais le prénom/nom/téléphone du client sur chaque ticket,
  // pour que l'agent identifie qui il appelle — pas juste "Client".
  // ==========================================
  async sendQueueUpdate(queueId: string) {
    try {
      const queueData = await this.queuesService.getQueueWithTickets(queueId);

      const updateData = {
        queueId: queueData.id,
        name: queueData.name,
        currentPosition: queueData.currentPosition,
        totalWaiting: queueData.tickets.length,
        estimatedWait: this.calculateEstimatedWait(queueData.tickets),
        tickets: queueData.tickets.map((ticket: any) => ({
          id: ticket.id,
          number: ticket.number,
          position: ticket.position,
          status: ticket.status,
          estimatedCallTime: ticket.estimatedCallTime,
          user: ticket.user
            ? {
                firstName: ticket.user.firstName,
                lastName: ticket.user.lastName,
                phone: ticket.user.phone,
              }
            : null,
        })),
        timestamp: new Date().toISOString(),
      };

      this.server.to(`queue-${queueId}`).emit('queue-update', updateData);
    } catch (error: any) {
      this.logger.error(`Erreur sendQueueUpdate: ${error.message}`);
    }
  }

  // ==========================================
  // NOTIFIER UN CLIENT QU'IL EST APPELÉ
  // Envoyé directement à sa room perso -> reçu peu importe l'écran affiché
  // ==========================================
  async notifyClient(
    ticketId: string,
    queueId: string,
    userId: string,
    ticketNumber: number,
  ) {
    const payload = {
      ticketId,
      queueId,
      ticketNumber,
      message: 'Votre ticket a été appelé !',
      timestamp: new Date().toISOString(),
    };

    this.server.to(`user-${userId}`).emit('ticket-called', payload);
    this.logger.log(`Ticket ${ticketId} appelé → notifié à user-${userId}`);
  }

  // ==========================================
  // ALARME "BIENTÔT VOTRE TOUR" (envoyée aux tickets en position <= seuil)
  // Envoyé directement à la room perso du client concerné
  // ==========================================
  async notifyAlmostCalled(
    ticketId: string,
    queueId: string,
    userId: string,
    ticketNumber: number,
    position: number,
  ) {
    const payload = {
      ticketId,
      queueId,
      ticketNumber,
      position,
      message:
        position === 1
          ? 'Vous êtes le prochain !'
          : `Encore ${position - 1} ticket(s) avant le vôtre`,
      timestamp: new Date().toISOString(),
    };

    this.server.to(`user-${userId}`).emit('next-ticket-alert', payload);
    this.logger.log(
      `Alerte position ${position} → user-${userId} (ticket #${ticketNumber})`,
    );
  }

  // ==========================================
  // CALCULER LE TEMPS D'ATTENTE ESTIMÉ
  // ==========================================
  private calculateEstimatedWait(tickets: any[]): number {
    const waitingTickets = tickets.filter((t) => t.status === 'WAITING');
    return waitingTickets.length * 5;
  }
}