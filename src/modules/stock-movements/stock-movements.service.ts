import {
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { UserRole } from '@prisma/client';
import {
  StockMovementFilterDto,
  StockMovementResponseDto,
} from './dtos/stock-movement.dto';
import { AuthUser } from 'src/common/utils/tenancy';

@Injectable()
export class StockMovementsService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    companyId: string,
    user: AuthUser,
    filters: StockMovementFilterDto,
  ): Promise<StockMovementResponseDto[]> {
    // Build where clause for inventory movements
    const whereClause: any = { companyId };

    // Filter by type
    if (filters.type) {
      whereClause.type = filters.type;
    }

    // Filter by date range
    if (filters.from || filters.to) {
      whereClause.createdAt = {};
      if (filters.from) {
        whereClause.createdAt.gte = new Date(filters.from);
      }
      if (filters.to) {
        whereClause.createdAt.lte = new Date(filters.to);
      }
    }

    // Filter by store or variant through inventory relation
    const inventoryWhere: any = {};

    if (user.role === UserRole.VENDEDOR) {
      if (!user.storeId) {
        throw new ForbiddenException('Vendedor no tiene un local asignado');
      }
      inventoryWhere.storeId = user.storeId;
    } else if (filters.storeId) {
      inventoryWhere.storeId = filters.storeId;
    }

    if (filters.variantId) {
      inventoryWhere.variantId = filters.variantId;
    }

    if (Object.keys(inventoryWhere).length > 0) {
      whereClause.inventory = inventoryWhere;
    }

    const movements = await this.prisma.inventoryMovement.findMany({
      where: whereClause,
      include: {
        inventory: {
          select: {
            storeId: true,
            variantId: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 500,
    });

    return movements.map((m) => this.mapToResponseDto(m));
  }

  private mapToResponseDto(m: any): StockMovementResponseDto {
    return {
      id: m.id,
      companyId: m.companyId,
      inventoryId: m.inventoryId,
      userId: m.userId,
      type: m.type,
      quantityDelta: m.quantityDelta,
      stockBefore: m.stockBefore,
      stockAfter: m.stockAfter,
      notes: m.notes || undefined,
      createdAt: m.createdAt,
      storeId: m.inventory?.storeId || undefined,
      variantId: m.inventory?.variantId || undefined,
    };
  }
}
