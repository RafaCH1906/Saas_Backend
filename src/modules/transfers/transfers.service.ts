import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { TransferStatus } from '@prisma/client';
import {
  CreateTransferDto,
  TransferResponseDto,
} from './dtos/transfer.dto';
import { AuthUser } from 'src/common/utils/tenancy';

@Injectable()
export class TransfersService {
  constructor(private prisma: PrismaService) {}

  async create(
    companyId: string,
    user: AuthUser,
    dto: CreateTransferDto,
  ): Promise<TransferResponseDto> {
    const { sourceStoreId, destinationStoreId, variantId, quantity } = dto;

    if (sourceStoreId === destinationStoreId) {
      throw new BadRequestException(
        'El local de origen y destino no pueden ser el mismo',
      );
    }

    // Verificar que ambas tiendas existan
    const [sourceStore, destStore] = await Promise.all([
      this.prisma.store.findFirst({ where: { id: sourceStoreId, companyId, active: true } }),
      this.prisma.store.findFirst({ where: { id: destinationStoreId, companyId, active: true } }),
    ]);

    if (!sourceStore) {
      throw new BadRequestException('Tienda de origen no encontrada o inactiva');
    }
    if (!destStore) {
      throw new BadRequestException('Tienda de destino no encontrada o inactiva');
    }

    // Verificar variante
    const variant = await this.prisma.productVariant.findFirst({
      where: { id: variantId, companyId, active: true },
    });
    if (!variant) {
      throw new NotFoundException('Variante de producto no encontrada');
    }

    // Verificar stock en origen
    const sourceInventory = await this.prisma.inventory.findUnique({
      where: {
        variantId_storeId: {
          variantId,
          storeId: sourceStoreId,
        },
      },
    });

    if (!sourceInventory || sourceInventory.stock < quantity) {
      const available = sourceInventory ? sourceInventory.stock : 0;
      throw new BadRequestException(
        `Stock insuficiente en origen. Disponible: ${available}, Requerido: ${quantity}`,
      );
    }

    // Crear transferencia y decrementar stock en origen (inmediato)
    const transfer = await this.prisma.$transaction(async (tx) => {
      const created = await tx.transfer.create({
        data: {
          companyId,
          sourceStoreId,
          destinationStoreId,
          variantId,
          quantity,
          status: TransferStatus.PENDING,
          createdById: user.sub,
        },
      });

      // Decrementar stock en origen inmediatamente
      await tx.inventory.update({
        where: { id: sourceInventory.id },
        data: {
          stock: { decrement: quantity },
        },
      });

      // Registrar movimiento de salida
      await tx.inventoryMovement.create({
        data: {
          companyId,
          inventoryId: sourceInventory.id,
          userId: user.sub,
          type: 'TRANSFER',
          quantityDelta: -quantity,
          stockBefore: sourceInventory.stock,
          stockAfter: sourceInventory.stock - quantity,
          notes: `Transferencia ${created.id} - Salida a ${destStore.name}`,
        },
      });

      return created;
    });

    return this.mapToResponseDto(transfer);
  }

  async confirm(
    id: string,
    companyId: string,
    user: AuthUser,
  ): Promise<TransferResponseDto> {
    const transfer = await this.prisma.transfer.findFirst({
      where: { id, companyId },
    });

    if (!transfer) {
      throw new NotFoundException('Transferencia no encontrada');
    }

    if (transfer.status !== TransferStatus.PENDING) {
      throw new BadRequestException(
        `La transferencia no puede confirmarse, estado actual: ${transfer.status}`,
      );
    }

    const result = await this.prisma.$transaction(async (tx) => {
      // Buscar o crear inventario en destino
      let destInventory = await tx.inventory.findUnique({
        where: {
          variantId_storeId: {
            variantId: transfer.variantId,
            storeId: transfer.destinationStoreId,
          },
        },
      });

      if (!destInventory) {
        destInventory = await tx.inventory.create({
          data: {
            companyId,
            variantId: transfer.variantId,
            storeId: transfer.destinationStoreId,
            stock: 0,
          },
        });
      }

      const stockBefore = destInventory.stock;

      // Incrementar stock en destino
      const updatedDest = await tx.inventory.update({
        where: { id: destInventory.id },
        data: {
          stock: { increment: transfer.quantity },
        },
      });

      // Registrar movimiento de entrada en destino
      await tx.inventoryMovement.create({
        data: {
          companyId,
          inventoryId: destInventory.id,
          userId: user.sub,
          type: 'TRANSFER',
          quantityDelta: transfer.quantity,
          stockBefore,
          stockAfter: updatedDest.stock,
          notes: `Transferencia ${transfer.id} - Entrada confirmada`,
        },
      });

      // Actualizar estado
      const updated = await tx.transfer.update({
        where: { id },
        data: {
          status: TransferStatus.CONFIRMED,
          resolvedById: user.sub,
        },
      });

      return updated;
    });

    return this.mapToResponseDto(result);
  }

  async cancel(
    id: string,
    companyId: string,
    user: AuthUser,
  ): Promise<TransferResponseDto> {
    const transfer = await this.prisma.transfer.findFirst({
      where: { id, companyId },
    });

    if (!transfer) {
      throw new NotFoundException('Transferencia no encontrada');
    }

    if (transfer.status !== TransferStatus.PENDING) {
      throw new BadRequestException(
        `La transferencia no puede cancelarse, estado actual: ${transfer.status}`,
      );
    }

    const result = await this.prisma.$transaction(async (tx) => {
      // Devolver stock al origen
      const sourceInventory = await tx.inventory.findUnique({
        where: {
          variantId_storeId: {
            variantId: transfer.variantId,
            storeId: transfer.sourceStoreId,
          },
        },
      });

      if (!sourceInventory) {
        throw new BadRequestException('Inventario de origen no encontrado para restaurar');
      }

      const stockBefore = sourceInventory.stock;

      const updatedSource = await tx.inventory.update({
        where: { id: sourceInventory.id },
        data: {
          stock: { increment: transfer.quantity },
        },
      });

      // Registrar movimiento de devolución
      await tx.inventoryMovement.create({
        data: {
          companyId,
          inventoryId: sourceInventory.id,
          userId: user.sub,
          type: 'TRANSFER',
          quantityDelta: transfer.quantity,
          stockBefore,
          stockAfter: updatedSource.stock,
          notes: `Transferencia ${transfer.id} - Cancelada, stock devuelto`,
        },
      });

      const updated = await tx.transfer.update({
        where: { id },
        data: {
          status: TransferStatus.CANCELLED,
          resolvedById: user.sub,
        },
      });

      return updated;
    });

    return this.mapToResponseDto(result);
  }

  async findAll(companyId: string): Promise<TransferResponseDto[]> {
    const transfers = await this.prisma.transfer.findMany({
      where: { companyId },
      orderBy: { createdAt: 'desc' },
    });

    return transfers.map((t) => this.mapToResponseDto(t));
  }

  private mapToResponseDto(transfer: any): TransferResponseDto {
    return {
      id: transfer.id,
      companyId: transfer.companyId,
      sourceStoreId: transfer.sourceStoreId,
      destinationStoreId: transfer.destinationStoreId,
      variantId: transfer.variantId,
      quantity: transfer.quantity,
      status: transfer.status,
      createdById: transfer.createdById,
      resolvedById: transfer.resolvedById || undefined,
      createdAt: transfer.createdAt,
      updatedAt: transfer.updatedAt,
    };
  }
}
