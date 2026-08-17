import { Module, forwardRef } from '@nestjs/common';
import { QueuesController } from './queues.controller';
import { TicketsController } from './tickets.controller';
import { QueuesService } from './queues.service';
import { QueueGateway } from './queue.gateway';
import { PrismaService } from '../prisma/prisma.service';
import { WalletModule } from '../wallet/wallet.module';

@Module({
  imports: [WalletModule],
  controllers: [QueuesController, TicketsController],
  providers: [QueuesService, QueueGateway, PrismaService],
  exports: [QueuesService],
})
export class QueuesModule {}