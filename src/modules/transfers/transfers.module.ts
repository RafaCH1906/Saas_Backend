import { Module } from '@nestjs/common';
import { TransfersService } from './transfers.service';
import { TransfersController } from './transfers.controller';
import { PrismaService } from 'src/prisma/prisma.service';

@Module({
  controllers: [TransfersController],
  providers: [TransfersService, PrismaService],
  exports: [TransfersService],
})
export class TransfersModule {}
