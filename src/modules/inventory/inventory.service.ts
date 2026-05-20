import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  CreateInventoryDto,
  UpdateInventoryDto,
  InventoryResponseDto,
} from './dtos/inventory.dto';

@Injectable()
export class InventoryService {
  constructor(private prisma: PrismaService) {}

  async create(
    companyId: string,
    createInventoryDto: CreateInventoryDto,
  ): Promise<InventoryResponseDto> {
    const { variantId, storeId, stock, minimumStock } = createInventoryDto;

    // Validate variant exists
    const variant = await this.prisma.productVariant.findUnique({
      where: { id: variantId },
      include: { product: true },
    });
    if (!variant) {
      throw new BadRequestException('Product variant not found');
    }

    // Validate store exists and belongs to company
    const store = await this.prisma.store.findFirst({
      where: { id: storeId, companyId },
    });
    if (!store) {
      throw new BadRequestException('Store not found');
    }

    // Check if inventory already exists for this variant and store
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
        variantId,
        storeId,
        stock,
        minimumStock: minimumStock || 0,
      },
    });

    return this.mapToResponseDto(inventory);
  }

  async findAll(companyId: string): Promise<InventoryResponseDto[]> {
    const inventories = await this.prisma.inventory.findMany({
      where: {
        store: {
          companyId,
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return inventories.map((inventory) => this.mapToResponseDto(inventory));
  }

  async findByStore(
    storeId: string,
    companyId: string,
  ): Promise<InventoryResponseDto[]> {
    // Validate store belongs to company
    const store = await this.prisma.store.findFirst({
      where: { id: storeId, companyId },
    });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    const inventories = await this.prisma.inventory.findMany({
      where: { storeId },
      orderBy: { updatedAt: 'desc' },
    });

    return inventories.map((inventory) => this.mapToResponseDto(inventory));
  }

  async findOne(id: string, companyId: string): Promise<InventoryResponseDto> {
    const inventory = await this.prisma.inventory.findFirst({
      where: {
        id,
        store: {
          companyId,
        },
      },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    return this.mapToResponseDto(inventory);
  }

  async update(
    id: string,
    companyId: string,
    updateInventoryDto: UpdateInventoryDto,
  ): Promise<InventoryResponseDto> {
    const inventory = await this.prisma.inventory.findFirst({
      where: {
        id,
        store: {
          companyId,
        },
      },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    const updatedInventory = await this.prisma.inventory.update({
      where: { id },
      data: updateInventoryDto,
    });

    return this.mapToResponseDto(updatedInventory);
  }

  async delete(id: string, companyId: string): Promise<void> {
    const inventory = await this.prisma.inventory.findFirst({
      where: {
        id,
        store: {
          companyId,
        },
      },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    await this.prisma.inventory.delete({
      where: { id },
    });
  }

  private mapToResponseDto(inventory: any): InventoryResponseDto {
    return {
      id: inventory.id,
      variantId: inventory.variantId,
      storeId: inventory.storeId,
      stock: inventory.stock,
      minimumStock: inventory.minimumStock,
      updatedAt: inventory.updatedAt,
    };
  }
}
