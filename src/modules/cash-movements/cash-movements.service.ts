import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CashRegisterStatus } from '@prisma/client';
import {
  CreateCashMovementDto,
  CashMovementResponseDto,
} from './dtos/cash-movement.dto';
import { AuthUser, assertVendorStoreAccess } from 'src/common/utils/tenancy';

@Injectable()
export class CashMovementsService {
  constructor(private prisma: PrismaService) {}

  async create(
    companyId: string,
    user: AuthUser,
    dto: CreateCashMovementDto,
  ): Promise<CashMovementResponseDto> {
    const { cashRegisterId, type, amount, concept } = dto;

    // Buscar caja registradora
    const register = await this.prisma.cashRegister.findFirst({
      where: { id: cashRegisterId, companyId },
    });

    if (!register) {
      throw new NotFoundException('Caja registradora no encontrada');
    }

    if (register.status !== CashRegisterStatus.OPEN) {
      throw new BadRequestException('La caja registradora se encuentra cerrada');
    }

    // Validar acceso del vendedor
    assertVendorStoreAccess(user, register.storeId);

    const movement = await this.prisma.cashMovement.create({
      data: {
        cashRegisterId,
        companyId,
        storeId: register.storeId,
        userId: user.sub,
        type,
        amount,
        concept,
      },
    });

    return this.mapToResponseDto(movement);
  }

  async findAllByRegister(
    companyId: string,
    user: AuthUser,
    cashRegisterId: string,
  ): Promise<CashMovementResponseDto[]> {
    const register = await this.prisma.cashRegister.findFirst({
      where: { id: cashRegisterId, companyId },
    });

    if (!register) {
      throw new NotFoundException('Caja registradora no encontrada');
    }

    assertVendorStoreAccess(user, register.storeId);

    const movements = await this.prisma.cashMovement.findMany({
      where: { cashRegisterId },
      orderBy: { createdAt: 'desc' },
    });

    return movements.map((m) => this.mapToResponseDto(m));
  }

  private mapToResponseDto(m: any): CashMovementResponseDto {
    return {
      id: m.id,
      cashRegisterId: m.cashRegisterId,
      companyId: m.companyId,
      storeId: m.storeId,
      userId: m.userId,
      type: m.type,
      amount: Number(m.amount),
      concept: m.concept,
      createdAt: m.createdAt,
    };
  }
}
