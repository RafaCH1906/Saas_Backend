import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CashRegisterStatus, UserRole } from '@prisma/client';
import {
  OpenCashRegisterDto,
  CloseCashRegisterDto,
  CashRegisterResponseDto,
} from './dtos/cash-register.dto';
import { AuthUser, assertVendorStoreAccess } from 'src/common/utils/tenancy';

@Injectable()
export class CashRegistersService {
  constructor(private prisma: PrismaService) {}

  async open(
    companyId: string,
    user: AuthUser,
    dto: OpenCashRegisterDto,
  ): Promise<CashRegisterResponseDto> {
    const { storeId, openingBalance } = dto;

    // Verificar acceso a local
    assertVendorStoreAccess(user, storeId);

    // Verificar que la tienda exista en la empresa
    const storeExists = await this.prisma.store.findFirst({
      where: { id: storeId, companyId, active: true },
    });
    if (!storeExists) {
      throw new BadRequestException('Tienda no encontrada o inactiva');
    }

    // Verificar si ya existe una caja abierta en esta tienda
    const activeRegister = await this.prisma.cashRegister.findFirst({
      where: {
        companyId,
        storeId,
        status: CashRegisterStatus.OPEN,
      },
    });

    if (activeRegister) {
      throw new BadRequestException(
        'Ya existe una caja abierta en este local',
      );
    }

    const newRegister = await this.prisma.cashRegister.create({
      data: {
        companyId,
        storeId,
        userId: user.sub,
        openingBalance,
        status: CashRegisterStatus.OPEN,
      },
    });

    return this.mapToResponseDto(newRegister);
  }

  async close(
    id: string,
    companyId: string,
    user: AuthUser,
    dto: CloseCashRegisterDto,
  ): Promise<CashRegisterResponseDto> {
    const register = await this.prisma.cashRegister.findFirst({
      where: { id, companyId },
    });

    if (!register) {
      throw new NotFoundException('Caja registradora no encontrada');
    }

    if (register.status === CashRegisterStatus.CLOSED) {
      throw new BadRequestException('La caja ya se encuentra cerrada');
    }

    // Validar acceso del vendedor a la caja de su tienda
    assertVendorStoreAccess(user, register.storeId);

    const updated = await this.prisma.cashRegister.update({
      where: { id },
      data: {
        closingBalance: dto.closingBalance,
        status: CashRegisterStatus.CLOSED,
        closedAt: new Date(),
        closedByUserId: user.sub,
      },
    });

    return this.mapToResponseDto(updated);
  }

  async findAll(companyId: string, user: AuthUser): Promise<CashRegisterResponseDto[]> {
    const whereClause: any = { companyId };

    if (user.role === UserRole.VENDEDOR) {
      if (!user.storeId) {
        throw new ForbiddenException(
          'Vendedor no tiene un local asignado',
        );
      }
      whereClause.storeId = user.storeId;
    }

    const registers = await this.prisma.cashRegister.findMany({
      where: whereClause,
      orderBy: { openedAt: 'desc' },
    });

    return registers.map((r) => this.mapToResponseDto(r));
  }

  async findOne(
    id: string,
    companyId: string,
    user: AuthUser,
  ): Promise<CashRegisterResponseDto> {
    const register = await this.prisma.cashRegister.findFirst({
      where: { id, companyId },
    });

    if (!register) {
      throw new NotFoundException('Caja registradora no encontrada');
    }

    assertVendorStoreAccess(user, register.storeId);

    return this.mapToResponseDto(register);
  }

  async getCurrentActive(
    companyId: string,
    user: AuthUser,
    storeId?: string,
  ): Promise<CashRegisterResponseDto> {
    let targetStoreId = storeId;

    if (user.role === UserRole.VENDEDOR) {
      targetStoreId = user.storeId;
    }

    if (!targetStoreId) {
      throw new BadRequestException('storeId es requerido para administradores');
    }

    const active = await this.prisma.cashRegister.findFirst({
      where: {
        companyId,
        storeId: targetStoreId,
        status: CashRegisterStatus.OPEN,
      },
    });

    if (!active) {
      throw new NotFoundException('No hay ninguna caja abierta en este local');
    }

    return this.mapToResponseDto(active);
  }

  private mapToResponseDto(register: any): CashRegisterResponseDto {
    return {
      id: register.id,
      companyId: register.companyId,
      storeId: register.storeId,
      userId: register.userId,
      openingBalance: Number(register.openingBalance),
      closingBalance: register.closingBalance ? Number(register.closingBalance) : undefined,
      status: register.status,
      openedAt: register.openedAt,
      closedAt: register.closedAt || undefined,
      closedByUserId: register.closedByUserId || undefined,
      createdAt: register.createdAt,
      updatedAt: register.updatedAt,
    };
  }
}
