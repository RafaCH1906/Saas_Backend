import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CashRegisterStatus } from '@prisma/client';
import {
  CreateReturnDto,
  ReturnResponseDto,
} from './dtos/return.dto';
import { AuthUser } from 'src/common/utils/tenancy';

@Injectable()
export class ReturnsService {
  constructor(private prisma: PrismaService) {}

  async create(
    companyId: string,
    user: AuthUser,
    dto: CreateReturnDto,
  ): Promise<ReturnResponseDto> {
    // 1. Buscar venta original
    const sale = await this.prisma.sale.findFirst({
      where: { id: dto.saleId, companyId },
      include: { items: true },
    });

    if (!sale) {
      throw new NotFoundException('Venta no encontrada');
    }

    // 2. Validar items a devolver
    let totalRefund = 0;
    const processedItems: Array<{
      saleItemId: string;
      variantId: string;
      quantity: number;
      refundAmount: number;
    }> = [];

    for (const returnItem of dto.items) {
      const saleItem = sale.items.find((si) => si.id === returnItem.saleItemId);
      if (!saleItem) {
        throw new BadRequestException(
          `SaleItem ${returnItem.saleItemId} no pertenece a la venta ${dto.saleId}`,
        );
      }

      if (returnItem.quantity > saleItem.quantity) {
        throw new BadRequestException(
          `No se puede devolver más de lo vendido para el item ${returnItem.saleItemId}. Vendido: ${saleItem.quantity}, Solicitado: ${returnItem.quantity}`,
        );
      }

      // Calcular monto de reembolso proporcional
      const unitTotal = Number(saleItem.total) / saleItem.quantity;
      const refundAmount = unitTotal * returnItem.quantity;

      processedItems.push({
        saleItemId: returnItem.saleItemId,
        variantId: saleItem.variantId,
        quantity: returnItem.quantity,
        refundAmount,
      });

      totalRefund += refundAmount;
    }

    // 3. Ejecutar devolución transaccionalmente
    const returnRecord = await this.prisma.$transaction(async (tx) => {
      // a. Crear devolución
      const createdReturn = await tx.return.create({
        data: {
          companyId,
          saleId: dto.saleId,
          storeId: sale.storeId,
          userId: user.sub,
          totalAmount: totalRefund,
        },
      });

      // b. Crear items de la devolución y ajustar inventarios
      for (const item of processedItems) {
        await tx.returnItem.create({
          data: {
            returnId: createdReturn.id,
            companyId,
            saleItemId: item.saleItemId,
            quantity: item.quantity,
            refundAmount: item.refundAmount,
          },
        });

        // Buscar inventario
        const inventory = await tx.inventory.findUnique({
          where: {
            variantId_storeId: {
              variantId: item.variantId,
              storeId: sale.storeId,
            },
          },
        });

        if (inventory) {
          const stockBefore = inventory.stock;

          const updated = await tx.inventory.update({
            where: { id: inventory.id },
            data: {
              stock: { increment: item.quantity },
            },
          });

          // Registrar movimiento RETURN
          await tx.inventoryMovement.create({
            data: {
              companyId,
              inventoryId: inventory.id,
              userId: user.sub,
              type: 'RETURN',
              quantityDelta: item.quantity,
              stockBefore,
              stockAfter: updated.stock,
              notes: `Devolución ${createdReturn.id}`,
            },
          });
        }
      }

      // c. Si hay caja abierta, registrar movimiento negativo (egreso) para el reembolso
      const activeRegister = await tx.cashRegister.findFirst({
        where: {
          companyId,
          storeId: sale.storeId,
          status: CashRegisterStatus.OPEN,
        },
      });

      if (activeRegister) {
        await tx.cashMovement.create({
          data: {
            cashRegisterId: activeRegister.id,
            companyId,
            storeId: sale.storeId,
            userId: user.sub,
            type: 'EXPENSE',
            amount: totalRefund,
            concept: `Devolución ${createdReturn.id} - Reembolso`,
          },
        });
      }

      return createdReturn;
    });

    return this.findOne(returnRecord.id, companyId);
  }

  async findAll(companyId: string): Promise<ReturnResponseDto[]> {
    const returns = await this.prisma.return.findMany({
      where: { companyId },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });

    return returns.map((r) => this.mapToResponseDto(r));
  }

  async findOne(id: string, companyId: string): Promise<ReturnResponseDto> {
    const returnRecord = await this.prisma.return.findFirst({
      where: { id, companyId },
      include: { items: true },
    });

    if (!returnRecord) {
      throw new NotFoundException('Devolución no encontrada');
    }

    return this.mapToResponseDto(returnRecord);
  }

  private mapToResponseDto(r: any): ReturnResponseDto {
    return {
      id: r.id,
      companyId: r.companyId,
      saleId: r.saleId,
      storeId: r.storeId,
      userId: r.userId,
      totalAmount: Number(r.totalAmount),
      items: (r.items || []).map((i: any) => ({
        id: i.id,
        saleItemId: i.saleItemId,
        quantity: i.quantity,
        refundAmount: Number(i.refundAmount),
      })),
      createdAt: r.createdAt,
    };
  }
}
