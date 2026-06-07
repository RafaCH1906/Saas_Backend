import { Module } from '@nestjs/common';
import { CashMovementsService } from './cash-movements.service';
import { CashMovementsController } from './cash-movements.controller';
import { PrismaService } from 'src/prisma/prisma.service';

@Module({
  controllers: [CashMovementsController],
  providers: [CashMovementsService, PrismaService],
  exports: [CashMovementsService],
})
export class CashMovementsModule {}
