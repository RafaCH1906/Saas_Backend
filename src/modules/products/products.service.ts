import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  CreateProductDto,
  UpdateProductDto,
  ProductResponseDto,
} from './dtos/product.dto';

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  private async assertCatalogOwnership(
    companyId: string,
    garmentTypeId: string,
    fitTypeId: string,
  ): Promise<void> {
    const [garmentType, fitType] = await Promise.all([
      this.prisma.garmentType.findFirst({
        where: { id: garmentTypeId, companyId },
      }),
      this.prisma.fitType.findFirst({
        where: { id: fitTypeId, companyId },
      }),
    ]);

    if (!garmentType) {
      throw new BadRequestException('Garment type not found in this company');
    }
    if (!fitType) {
      throw new BadRequestException('Fit type not found in this company');
    }
  }

  async create(
    companyId: string,
    createProductDto: CreateProductDto,
  ): Promise<ProductResponseDto> {
    const { garmentTypeId, fitTypeId, unitCode, ...rest } = createProductDto;

    await this.assertCatalogOwnership(companyId, garmentTypeId, fitTypeId);

    const product = await this.prisma.product.create({
      data: {
        companyId,
        garmentTypeId,
        fitTypeId,
        unitCode: unitCode ?? 'NIU',
        ...rest,
      },
    });

    return this.mapToResponseDto(product);
  }

  async findAll(companyId: string): Promise<ProductResponseDto[]> {
    const products = await this.prisma.product.findMany({
      where: { companyId },
      orderBy: { createdAt: 'desc' },
    });

    return products.map((product) => this.mapToResponseDto(product));
  }

  async findOne(id: string, companyId: string): Promise<ProductResponseDto> {
    const product = await this.prisma.product.findFirst({
      where: { id, companyId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return this.mapToResponseDto(product);
  }

  async update(
    id: string,
    companyId: string,
    updateProductDto: UpdateProductDto,
  ): Promise<ProductResponseDto> {
    const product = await this.prisma.product.findFirst({
      where: { id, companyId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const garmentTypeId =
      updateProductDto.garmentTypeId ?? product.garmentTypeId;
    const fitTypeId = updateProductDto.fitTypeId ?? product.fitTypeId;

    if (updateProductDto.garmentTypeId || updateProductDto.fitTypeId) {
      await this.assertCatalogOwnership(companyId, garmentTypeId, fitTypeId);
    }

    const updatedProduct = await this.prisma.product.update({
      where: { id },
      data: updateProductDto,
    });

    return this.mapToResponseDto(updatedProduct);
  }

  async deactivate(id: string, companyId: string): Promise<ProductResponseDto> {
    const product = await this.prisma.product.findFirst({
      where: { id, companyId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const updatedProduct = await this.prisma.product.update({
      where: { id },
      data: { active: false },
    });

    return this.mapToResponseDto(updatedProduct);
  }

  private mapToResponseDto(product: {
    id: string;
    companyId: string;
    garmentTypeId: string;
    fitTypeId: string;
    modelName: string;
    description: string | null;
    unitCode: string;
    sunatProductCode: string | null;
    active: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): ProductResponseDto {
    return {
      id: product.id,
      companyId: product.companyId,
      garmentTypeId: product.garmentTypeId,
      fitTypeId: product.fitTypeId,
      modelName: product.modelName,
      description: product.description || undefined,
      unitCode: product.unitCode,
      sunatProductCode: product.sunatProductCode || undefined,
      active: product.active,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };
  }
}
