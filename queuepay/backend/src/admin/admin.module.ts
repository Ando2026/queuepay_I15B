import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { PrismaService } from '../prisma/prisma.service';
import { QueuesModule } from '../queues/queues.module'; // ✅ AJOUTER CET IMPORT

@Module({
  imports: [QueuesModule], // ✅ AJOUTER QUEUESMODULE DANS LES IMPORTS
  controllers: [AdminController],
  providers: [AdminService, PrismaService],
  exports: [AdminService],
})
export class AdminModule {}