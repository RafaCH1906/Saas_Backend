import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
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

  async deactivate(id: string, companyId: string): Promise<StoreResponseDto> {
    const store = await this.prisma.store.findFirst({
      where: { id, companyId },
    });

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    const activeUsers = await this.prisma.user.count({
      where: { storeId: id, active: true },
    });

    if (activeUsers > 0) {
      throw new BadRequestException(
        'No se puede desactivar un local con usuarios activos',
      );
    }

    const updatedStore = await this.prisma.store.update({
      where: { id },
      data: { active: false },
    });

    return this.mapToResponseDto(updatedStore);
  }

  private mapToResponseDto(store: {
    id: string;
    companyId: string;
    code: string;
    name: string;
    address: string;
    ubigeo: string;
    active: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): StoreResponseDto {
    return {
      id: store.id,
      companyId: store.companyId,
      code: store.code,
      name: store.name,
      address: store.address,
      ubigeo: store.ubigeo,
      active: store.active,
      createdAt: store.createdAt,
      updatedAt: store.updatedAt,
    };
  }
}
