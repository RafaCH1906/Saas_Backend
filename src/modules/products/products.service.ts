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

  async create(
    companyId: string,
    createProductDto: CreateProductDto,
  ): Promise<ProductResponseDto> {
    const { garmentTypeId, fitTypeId } = createProductDto;

    // Validate garment type exists
    const garmentType = await this.prisma.garmentType.findUnique({
      where: { id: garmentTypeId },
    });
    if (!garmentType) {
      throw new BadRequestException('Garment type not found');
    }

    // Validate fit type exists
    const fitType = await this.prisma.fitType.findUnique({
      where: { id: fitTypeId },
    });
    if (!fitType) {
      throw new BadRequestException('Fit type not found');
    }

    const product = await this.prisma.product.create({
      data: {
        companyId,
        ...createProductDto,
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

    // Validate garment type if being updated
    if (updateProductDto.garmentTypeId) {
      const garmentType = await this.prisma.garmentType.findUnique({
        where: { id: updateProductDto.garmentTypeId },
      });
      if (!garmentType) {
        throw new BadRequestException('Garment type not found');
      }
    }

    // Validate fit type if being updated
    if (updateProductDto.fitTypeId) {
      const fitType = await this.prisma.fitType.findUnique({
        where: { id: updateProductDto.fitTypeId },
      });
      if (!fitType) {
        throw new BadRequestException('Fit type not found');
      }
    }

    const updatedProduct = await this.prisma.product.update({
      where: { id },
      data: updateProductDto,
    });

    return this.mapToResponseDto(updatedProduct);
  }

  async delete(id: string, companyId: string): Promise<void> {
    const product = await this.prisma.product.findFirst({
      where: { id, companyId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    await this.prisma.product.delete({
      where: { id },
    });
  }

  private mapToResponseDto(product: any): ProductResponseDto {
    return {
      id: product.id,
      companyId: product.companyId,
      garmentTypeId: product.garmentTypeId,
      fitTypeId: product.fitTypeId,
      modelName: product.modelName,
      description: product.description || undefined,
      active: product.active,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };
  }
}
