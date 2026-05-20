import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  CreateStoreDto,
  UpdateStoreDto,
  StoreResponseDto,
} from './dtos/store.dto';

@Injectable()
export class StoresService {
  constructor(private prisma: PrismaService) {}

  async create(
    companyId: string,
    createStoreDto: CreateStoreDto,
  ): Promise<StoreResponseDto> {
    const store = await this.prisma.store.create({
      data: {
        companyId,
        ...createStoreDto,
      },
    });

    return this.mapToResponseDto(store);
  }

  async findAll(companyId: string): Promise<StoreResponseDto[]> {
    const stores = await this.prisma.store.findMany({
      where: { companyId },
      orderBy: { createdAt: 'desc' },
    });

    return stores.map((store) => this.mapToResponseDto(store));
  }

  async findOne(id: string, companyId: string): Promise<StoreResponseDto> {
    const store = await this.prisma.store.findFirst({
      where: { id, companyId },
    });

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    return this.mapToResponseDto(store);
  }

  async update(
    id: string,
    companyId: string,
    updateStoreDto: UpdateStoreDto,
  ): Promise<StoreResponseDto> {
    const store = await this.prisma.store.findFirst({
      where: { id, companyId },
    });

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    const updatedStore = await this.prisma.store.update({
      where: { id },
      data: updateStoreDto,
    });

    return this.mapToResponseDto(updatedStore);
  }

  async delete(id: string, companyId: string): Promise<void> {
    const store = await this.prisma.store.findFirst({
      where: { id, companyId },
    });

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    await this.prisma.store.delete({
      where: { id },
    });
  }

  private mapToResponseDto(store: any): StoreResponseDto {
    return {
      id: store.id,
      companyId: store.companyId,
      name: store.name,
      address: store.address,
      createdAt: store.createdAt,
      updatedAt: store.updatedAt,
    };
  }
}
