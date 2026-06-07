import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CashRegisterStatus, UserRole } from '@prisma/client';
import {
  CreateSaleDto,
  SaleResponseDto,
} from './dtos/sale.dto';
import { AuthUser, assertVendorStoreAccess } from 'src/common/utils/tenancy';

@Injectable()
export class SalesService {
  constructor(private prisma: PrismaService) {}

  async create(
    companyId: string,
    user: AuthUser,
    dto: CreateSaleDto,
  ): Promise<SaleResponseDto> {
    // 1. Validar acceso a local del vendedor
    assertVendorStoreAccess(user, dto.storeId);

    // 2. Validar que la caja esté abierta en este local
    const activeRegister = await this.prisma.cashRegister.findFirst({
      where: {
        companyId,
        storeId: dto.storeId,
        status: CashRegisterStatus.OPEN,
      },
    });

    if (!activeRegister) {
      throw new BadRequestException('No hay una caja abierta en este local');
    }

    // 3. Verificar stock y calcular precios
    const itemsWithPrices: Array<{
      variantId: string;
      quantity: number;
      unitPrice: number;
      subtotal: number;
      igv: number;
      total: number;
      inventoryId: string;
      currentStock: number;
    }> = [];
    let totalSubtotal = 0;
    let totalIgv = 0;
    let totalTotal = 0;
    let totalDiscount = 0;

    for (const item of dto.items) {
      const variant = await this.prisma.productVariant.findFirst({
        where: { id: item.variantId, companyId, active: true },
      });

      if (!variant) {
        throw new NotFoundException(
          `Variante de producto con ID ${item.variantId} no encontrada`,
        );
      }

      // Buscar stock
      const inventory = await this.prisma.inventory.findUnique({
        where: {
          variantId_storeId: {
            variantId: item.variantId,
            storeId: dto.storeId,
          },
        },
      });

      if (!inventory || inventory.stock < item.quantity) {
        const available = inventory ? inventory.stock : 0;
        throw new BadRequestException(
          `Stock insuficiente para variante ${variant.sku}. Requerido: ${item.quantity}, Disponible: ${available}`,
        );
      }

      // Regla de descuento mayorista (quantity >= 6)
      const isWholesale = item.quantity >= 6;
      const basePrice = isWholesale ? variant.wholesalePrice : variant.retailPrice;

      // Calcular descuento unitario
      const unitPriceNum = Number(basePrice);
      const regularPriceNum = Number(variant.retailPrice);
      const discountAmount = isWholesale ? (regularPriceNum - unitPriceNum) * item.quantity : 0;
      totalDiscount += discountAmount;

      let subtotal = 0;
      let igv = 0;
      let total = 0;

      if (variant.priceIncludesIgv) {
        total = unitPriceNum * item.quantity;
        subtotal = total / 1.18;
        igv = total - subtotal;
      } else {
        subtotal = unitPriceNum * item.quantity;
        igv = subtotal * 0.18;
        total = subtotal + igv;
      }

      itemsWithPrices.push({
        variantId: item.variantId,
        quantity: item.quantity,
        unitPrice: unitPriceNum,
        subtotal,
        igv,
        total,
        inventoryId: inventory.id,
        currentStock: inventory.stock,
      });

      totalSubtotal += subtotal;
      totalIgv += igv;
      totalTotal += total;
    }

    // 4. Validar pagos
    const totalPayments = dto.payments.reduce((acc, p) => acc + p.amount, 0);
    if (totalPayments < totalTotal) {
      throw new BadRequestException(
        `El total pagado (${totalPayments.toFixed(2)}) es menor al total de la venta (${totalTotal.toFixed(2)})`,
      );
    }

    const change = totalPayments - totalTotal;

    // 5. Ejecutar venta transaccionalmente
    const sale = await this.prisma.$transaction(async (tx) => {
      // a. Crear venta
      const createdSale = await tx.sale.create({
        data: {
          companyId,
          storeId: dto.storeId,
          userId: user.sub,
          customerId: dto.customerId || null,
          cashRegisterId: activeRegister.id,
          totalAmount: totalTotal,
          subtotal: totalSubtotal,
          igv: totalIgv,
          discount: totalDiscount,
          tipoComprobante: dto.tipoComprobante || '00',
          serieDocumento: dto.serieDocumento || null,
          numeroDocumento: dto.numeroDocumento || null,
          sunatEstado: dto.tipoComprobante && dto.tipoComprobante !== '00' ? 'PENDIENTE' : null,
        },
      });

      // b. Crear saleItems, actualizar inventarios y crear movimientos de inventario
      for (const item of itemsWithPrices) {
        await tx.saleItem.create({
          data: {
            saleId: createdSale.id,
            companyId,
            variantId: item.variantId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            subtotal: item.subtotal,
            igv: item.igv,
            total: item.total,
          },
        });

        // Decrementar inventario
        const updatedInventory = await tx.inventory.update({
          where: { id: item.inventoryId },
          data: {
            stock: {
              decrement: item.quantity,
            },
          },
        });

        // Registrar movimiento
        await tx.inventoryMovement.create({
          data: {
            companyId,
            inventoryId: item.inventoryId,
            userId: user.sub,
            type: 'SALE',
            quantityDelta: -item.quantity,
            stockBefore: item.currentStock,
            stockAfter: updatedInventory.stock,
            notes: `Venta ${createdSale.id}`,
          },
        });
      }

      // c. Registrar pagos de la venta
      for (const payment of dto.payments) {
        await tx.salePayment.create({
          data: {
            saleId: createdSale.id,
            companyId,
            method: payment.method,
            amount: payment.amount,
          },
        });
      }

      // d. Si hay pago en efectivo (CASH), registrar en la caja
      const cashPayment = dto.payments.find((p) => p.method === 'CASH');
      if (cashPayment) {
        const netCashAmount = cashPayment.amount - change;
        if (netCashAmount > 0) {
          await tx.cashMovement.create({
            data: {
              cashRegisterId: activeRegister.id,
              companyId,
              storeId: dto.storeId,
              userId: user.sub,
              type: 'INCOME',
              amount: netCashAmount,
              concept: `Venta ${createdSale.id}`,
            },
          });
        }
      }

      return createdSale;
    });

    return this.findOne(sale.id, companyId, user);
  }

  async findAll(
    companyId: string,
    user: AuthUser,
    filters: { storeId?: string; from?: string; to?: string },
  ): Promise<SaleResponseDto[]> {
    const whereClause: any = { companyId };

    // Filtros de rol
    if (user.role === UserRole.VENDEDOR) {
      whereClause.storeId = user.storeId;
    } else if (filters.storeId) {
      whereClause.storeId = filters.storeId;
    }

    // Filtros de fecha
    if (filters.from || filters.to) {
      whereClause.createdAt = {};
      if (filters.from) {
        whereClause.createdAt.gte = new Date(filters.from);
      }
      if (filters.to) {
        whereClause.createdAt.lte = new Date(filters.to);
      }
    }

    const sales = await this.prisma.sale.findMany({
      where: whereClause,
      include: {
        items: true,
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return sales.map((s) => this.mapToResponseDto(s));
  }

  async findOne(
    id: string,
    companyId: string,
    user: AuthUser,
  ): Promise<SaleResponseDto> {
    const sale = await this.prisma.sale.findFirst({
      where: { id, companyId },
      include: {
        items: true,
        payments: true,
      },
    });

    if (!sale) {
      throw new NotFoundException('Venta no encontrada');
    }

    assertVendorStoreAccess(user, sale.storeId);

    return this.mapToResponseDto(sale);
  }

  private mapToResponseDto(sale: any): SaleResponseDto {
    return {
      id: sale.id,
      companyId: sale.companyId,
      storeId: sale.storeId,
      userId: sale.userId,
      customerId: sale.customerId || undefined,
      cashRegisterId: sale.cashRegisterId,
      totalAmount: Number(sale.totalAmount),
      subtotal: Number(sale.subtotal),
      igv: Number(sale.igv),
      discount: Number(sale.discount),
      tipoComprobante: sale.tipoComprobante || undefined,
      serieDocumento: sale.serieDocumento || undefined,
      numeroDocumento: sale.numeroDocumento || undefined,
      sunatEstado: sale.sunatEstado || undefined,
      sunatEnviadoAt: sale.sunatEnviadoAt || undefined,
      items: sale.items.map((i: any) => ({
        id: i.id,
        variantId: i.variantId,
        quantity: i.quantity,
        unitPrice: Number(i.unitPrice),
        subtotal: Number(i.subtotal),
        igv: Number(i.igv),
        total: Number(i.total),
      })),
      payments: sale.payments.map((p: any) => ({
        id: p.id,
        method: p.method,
        amount: Number(p.amount),
        createdAt: p.createdAt,
      })),
      createdAt: sale.createdAt,
      updatedAt: sale.updatedAt,
    };
  }
}
