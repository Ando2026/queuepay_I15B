import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  // ==========================================
  // SECTION 5.1 - TABLEAU DE BORD
  // ==========================================

  async getDashboardStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());

    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    // Tickets vendus aujourd'hui
    const todayTickets = await this.prisma.ticket.count({
      where: {
        createdAt: { gte: today },
        status: { in: ['WAITING', 'CALLED', 'SERVED'] },
      },
    });

    // Tickets vendus cette semaine
    const weekTickets = await this.prisma.ticket.count({
      where: {
        createdAt: { gte: startOfWeek },
        status: { in: ['WAITING', 'CALLED', 'SERVED'] },
      },
    });

    // Tickets vendus ce mois
    const monthTickets = await this.prisma.ticket.count({
      where: {
        createdAt: { gte: startOfMonth },
        status: { in: ['WAITING', 'CALLED', 'SERVED'] },
      },
    });

    // ==========================================
    // RECETTES — total / jour / semaine / mois + courbe 7 jours
    // ==========================================
    const [revenueTotal, revenueToday, revenueWeek, revenueMonth] = await Promise.all([
      this.prisma.transaction.aggregate({
        where: { type: 'PAYMENT', status: 'SUCCESS' },
        _sum: { amount: true },
      }),
      this.prisma.transaction.aggregate({
        where: { type: 'PAYMENT', status: 'SUCCESS', createdAt: { gte: today } },
        _sum: { amount: true },
      }),
      this.prisma.transaction.aggregate({
        where: { type: 'PAYMENT', status: 'SUCCESS', createdAt: { gte: startOfWeek } },
        _sum: { amount: true },
      }),
      this.prisma.transaction.aggregate({
        where: { type: 'PAYMENT', status: 'SUCCESS', createdAt: { gte: startOfMonth } },
        _sum: { amount: true },
      }),
    ]);

    // Courbe des 7 derniers jours, pour le graphique du dashboard
    const last7DaysRaw: { date: Date; amount: number }[] = await this.prisma.$queryRaw`
      SELECT
        DATE(created_at) as date,
        SUM(amount)::float as amount
      FROM transactions
      WHERE type = 'PAYMENT'
        AND status = 'SUCCESS'
        AND created_at >= ${sevenDaysAgo}
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `;

    // On complète les jours sans transaction avec 0, pour que la courbe
    // affiche bien 7 points continus même s'il n'y a pas eu de vente un jour donné
    const last7Days: { date: string; amount: number }[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo);
      d.setDate(d.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      const found = last7DaysRaw.find((r) => r.date.toISOString().slice(0, 10) === key);
      last7Days.push({ date: key, amount: found?.amount ?? 0 });
    }

    // Taux de présence (tickets servis / tickets appelés)
    const calledTickets = await this.prisma.ticket.count({
      where: { status: { in: ['CALLED', 'SERVED'] } },
    });

    const servedTickets = await this.prisma.ticket.count({
      where: { status: 'SERVED' },
    });

    const attendanceRate = calledTickets > 0
      ? Math.round((servedTickets / calledTickets) * 100)
      : 0;

    // Temps moyen d'attente (en minutes)
    const servedWithWait = await this.prisma.ticket.findMany({
      where: {
        status: 'SERVED',
        calledAt: { not: null },
      },
      select: {
        createdAt: true,
        calledAt: true,
      },
    });

    let avgWaitTime = 0;
    if (servedWithWait.length > 0) {
      const totalWait = servedWithWait.reduce((acc, t) => {
        if (t.calledAt && t.createdAt) {
          const wait = t.calledAt.getTime() - t.createdAt.getTime();
          return acc + wait;
        }
        return acc;
      }, 0);
      avgWaitTime = Math.round(totalWait / servedWithWait.length / 1000 / 60);
    }

    // Affluence par heure (aujourd'hui)
    const hourlyData = await this.prisma.$queryRaw`
      SELECT 
        EXTRACT(HOUR FROM created_at) as hour,
        COUNT(*) as count
      FROM tickets
      WHERE created_at::date = CURRENT_DATE
      GROUP BY hour
      ORDER BY hour ASC
    `;

    // Alertes
    const alerts: any[] = [];

    // File saturée
    const saturatedQueues = await this.prisma.queue.findMany({
      include: {
        tickets: {
          where: { status: { in: ['WAITING', 'CALLED'] } },
        },
      },
    });

    for (const queue of saturatedQueues) {
      if (queue.tickets.length >= queue.capacity * 0.8) {
        alerts.push({
          type: 'SATURATION',
          message: `File ${queue.name} saturée (${queue.tickets.length}/${queue.capacity})`,
          severity: 'warning',
          queueId: queue.id,
        });
      }
    }

    return {
      tickets: {
        today: todayTickets,
        week: weekTickets,
        month: monthTickets,
      },
      revenues: {
        total: revenueTotal._sum.amount || 0,
        today: revenueToday._sum.amount || 0,
        week: revenueWeek._sum.amount || 0,
        month: revenueMonth._sum.amount || 0,
        last7Days,
      },
      attendanceRate,
      averageWaitTime: avgWaitTime,
      hourlyData,
      alerts,
    };
  }
}