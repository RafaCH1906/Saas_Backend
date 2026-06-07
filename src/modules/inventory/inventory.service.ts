import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import {
  InventoryMovementType,
  Prisma,
  UserRole,
} from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  CreateInventoryDto,
  UpdateInventoryDto,
  InventoryResponseDto,
  StockAdjustmentDto,
  InventoryMovementResponseDto,
} from './dtos/inventory.dto';
import { AuthUser, assertVendorStoreAccess } from 'src/common/utils/tenancy';

@Injectable()
export class InventoryService {
  constructor(private prisma: PrismaService) {}

  private resolveDelta(
    type: InventoryMovementType,
    quantity: number,
  ): number {
    switch (type) {
      case InventoryMovementType.IN:
        return quantity;
      case InventoryMovementType.OUT:
      case InventoryMovementType.SALE:
        return -quantity;
      case InventoryMovementType.ADJUST:
        throw new BadRequestException(
          'ADJUST usa cantidad como stock objetivo, no como delta',
        );
      case InventoryMovementType.TRANSFER:
        throw new BadRequestException(
          'TRANSFER se implementará en Parte 2 con ventas entre locales',
        );
      default:
        throw new BadRequestException('Tipo de movimiento inválido');
    }
  }

  private async getInventoryForTenant(
    id: string,
    companyId: string,
  ) {
    return this.prisma.inventory.findFirst({
      where: {
        id,
        companyId,
      },
      include: { store: true, variant: true },
    });
  }

  async create(
    companyId: string,
    createInventoryDto: CreateInventoryDto,
  ): Promise<InventoryResponseDto> {
    const { variantId, storeId, stock, minimumStock } = createInventoryDto;

    const variant = await this.prisma.productVariant.findFirst({
      where: { id: variantId, companyId },
    });
    if (!variant) {
      throw new BadRequestException('Product variant not found in this company');
    }

    const store = await this.prisma.store.findFirst({
      where: { id: storeId, companyId, active: true },
    });
    if (!store) {
      throw new BadRequestException('Store not found in this company');
    }

    const existingInventory = await this.prisma.inventory.findUnique({
      where: { variantId_storeId: { variantId, storeId } },
    });
    if (existingInventory) {
      throw new BadRequestException(
        'Inventory already exists for this variant and store',
      );
    }

    const inventory = await this.prisma.inventory.create({
      data: {
        companyId,
        variantId,
        storeId,
        stock,
        minimumStock: minimumStock ?? 0,
      },
    });

    return this.mapToResponseDto(inventory);
  }

  async findAll(
    companyId: string,
    user: AuthUser,
  ): Promise<InventoryResponseDto[]> {
    const where: Prisma.InventoryWhereInput = {
      companyId,
    };

    if (user.role === UserRole.VENDEDOR) {
      if (!user.storeId) {
        throw new ForbiddenException('Vendedor sin local asignado');
      }
      where.storeId = user.storeId;
    }

    const inventories = await this.prisma.inventory.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
    });

    return inventories.map((inventory) => this.mapToResponseDto(inventory));
  }

  async findByStore(
    storeId: string,
    companyId: string,
    user: AuthUser,
  ): Promise<InventoryResponseDto[]> {
    const store = await this.prisma.store.findFirst({
      where: { id: storeId, companyId },
    });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    assertVendorStoreAccess(user, storeId);

    const inventories = await this.prisma.inventory.findMany({
      where: {
        storeId,
        companyId,
      },
      orderBy: { updatedAt: 'desc' },
    });

    return inventories.map((inventory) => this.mapToResponseDto(inventory));
  }

  async findOne(
    id: string,
    companyId: string,
    user: AuthUser,
  ): Promise<InventoryResponseDto> {
    const inventory = await this.getInventoryForTenant(id, companyId);

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    assertVendorStoreAccess(user, inventory.storeId);

    return this.mapToResponseDto(inventory);
  }

  async updateMinimumStock(
    id: string,
    companyId: string,
    user: AuthUser,
    updateInventoryDto: UpdateInventoryDto,
  ): Promise<InventoryResponseDto> {
    const inventory = await this.getInventoryForTenant(id, companyId);

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    assertVendorStoreAccess(user, inventory.storeId);

    const updatedInventory = await this.prisma.inventory.update({
      where: { id },
      data: { minimumStock: updateInventoryDto.minimumStock },
    });

    return this.mapToResponseDto(updatedInventory);
  }

  async adjustStock(
    id: string,
    companyId: string,
    userId: string,
    user: AuthUser,
    dto: StockAdjustmentDto,
  ): Promise<InventoryMovementResponseDto> {
    const inventory = await this.getInventoryForTenant(id, companyId);

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    assertVendorStoreAccess(user, inventory.storeId);

    if (dto.type === InventoryMovementType.ADJUST && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Solo ADMIN puede hacer ajustes ADJUST');
    }

    const stockBefore = inventory.stock;
    let quantityDelta: number;
    let stockAfter: number;

    if (dto.type === InventoryMovementType.ADJUST) {
      stockAfter = dto.quantity;
      quantityDelta = stockAfter - stockBefore;
      if (quantityDelta === 0) {
        throw new BadRequestException('El stock ya está en ese valor');
      }
    } else {
      quantityDelta = this.resolveDelta(dto.type, dto.quantity);
      stockAfter = stockBefore + quantityDelta;
    }

    if (stockAfter < 0) {
      throw new BadRequestException('Stock insuficiente para esta operación');
    }

    const movement = await this.prisma.$transaction(async (tx) => {
      await tx.inventory.update({
        where: { id },
        data: { stock: stockAfter },
      });

      return tx.inventoryMovement.create({
        data: {
          companyId,
          inventoryId: id,
          userId,
          type: dto.type,
          quantityDelta,
          stockBefore,
          stockAfter,
          notes: dto.notes,
        },
      });
    });

    return this.mapMovementToDto(movement);
  }

  async listMovements(
    id: string,
    companyId: string,
    user: AuthUser,
  ): Promise<InventoryMovementResponseDto[]> {
    const inventory = await this.getInventoryForTenant(id, companyId);

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    assertVendorStoreAccess(user, inventory.storeId);

    const movements = await this.prisma.inventoryMovement.findMany({
      where: { inventoryId: id },
      orderBy: { createdAt: 'desc' },
    });

    return movements.map((m) => this.mapMovementToDto(m));
  }

  private mapToResponseDto(inventory: {
    id: string;
    companyId: string;
    variantId: string;
    storeId: string;
    stock: number;
    reservedStock: number;
    minimumStock: number;
    createdAt: Date;
    updatedAt: Date;
  }): InventoryResponseDto {
    return {
      id: inventory.id,
      companyId: inventory.companyId,
      variantId: inventory.variantId,
      storeId: inventory.storeId,
      stock: inventory.stock,
      reservedStock: inventory.reservedStock,
      minimumStock: inventory.minimumStock,
      createdAt: inventory.createdAt,
      updatedAt: inventory.updatedAt,
    };
  }

  private mapMovementToDto(movement: {
    id: string;
    companyId: string;
    inventoryId: string;
    type: InventoryMovementType;
    quantityDelta: number;
    stockBefore: number;
    stockAfter: number;
    notes: string | null;
    createdAt: Date;
  }): InventoryMovementResponseDto {
    return {
      id: movement.id,
      companyId: movement.companyId,
      inventoryId: movement.inventoryId,
      type: movement.type,
      quantityDelta: movement.quantityDelta,
      stockBefore: movement.stockBefore,
      stockAfter: movement.stockAfter,
      notes: movement.notes || undefined,
      createdAt: movement.createdAt,
    };
  }
}
