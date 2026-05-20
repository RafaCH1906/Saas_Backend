import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  CreateProductVariantDto,
  UpdateProductVariantDto,
  ProductVariantResponseDto,
} from './dtos/product-variant.dto';
import { Decimal } from '@prisma/client/runtime/library';

@Injectable()
export class ProductVariantsService {
  constructor(private prisma: PrismaService) {}

  async create(
    createProductVariantDto: CreateProductVariantDto,
  ): Promise<ProductVariantResponseDto> {
    const { productId, colorId, sizeId, sku } = createProductVariantDto;

    // Validate product exists
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) {
      throw new BadRequestException('Product not found');
    }

    // Validate color exists
    const color = await this.prisma.color.findUnique({
      where: { id: colorId },
    });
    if (!color) {
      throw new BadRequestException('Color not found');
    }

    // Validate size exists
    const size = await this.prisma.size.findUnique({
      where: { id: sizeId },
    });
    if (!size) {
      throw new BadRequestException('Size not found');
    }

    // Check SKU uniqueness
    const existingSku = await this.prisma.productVariant.findUnique({
      where: { sku },
    });
    if (existingSku) {
      throw new BadRequestException('SKU already exists');
    }

    const variant = await this.prisma.productVariant.create({
      data: {
        productId,
        colorId,
        sizeId,
        sku,
        barcode: createProductVariantDto.barcode,
        retailPrice: new Decimal(createProductVariantDto.retailPrice),
        wholesalePrice: new Decimal(createProductVariantDto.wholesalePrice),
      },
    });

    return this.mapToResponseDto(variant);
  }

  async findAll(): Promise<ProductVariantResponseDto[]> {
    const variants = await this.prisma.productVariant.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return variants.map((variant) => this.mapToResponseDto(variant));
  }

  async findOne(id: string): Promise<ProductVariantResponseDto> {
    const variant = await this.prisma.productVariant.findUnique({
      where: { id },
    });

    if (!variant) {
      throw new NotFoundException('Product variant not found');
    }

    return this.mapToResponseDto(variant);
  }

  async update(
    id: string,
    updateProductVariantDto: UpdateProductVariantDto,
  ): Promise<ProductVariantResponseDto> {
    const variant = await this.prisma.productVariant.findUnique({
      where: { id },
    });

    if (!variant) {
      throw new NotFoundException('Product variant not found');
    }

    // Validate color if being updated
    if (updateProductVariantDto.colorId) {
      const color = await this.prisma.color.findUnique({
        where: { id: updateProductVariantDto.colorId },
      });
      if (!color) {
        throw new BadRequestException('Color not found');
      }
    }

    // Validate size if being updated
    if (updateProductVariantDto.sizeId) {
      const size = await this.prisma.size.findUnique({
        where: { id: updateProductVariantDto.sizeId },
      });
      if (!size) {
        throw new BadRequestException('Size not found');
      }
    }

    const updateData: any = { ...updateProductVariantDto };

    // Convert price strings to Decimal
    if (updateProductVariantDto.retailPrice) {
      updateData.retailPrice = new Decimal(updateProductVariantDto.retailPrice);
    }
    if (updateProductVariantDto.wholesalePrice) {
      updateData.wholesalePrice = new Decimal(updateProductVariantDto.wholesalePrice);
    }

    const updatedVariant = await this.prisma.productVariant.update({
      where: { id },
      data: updateData,
    });

    return this.mapToResponseDto(updatedVariant);
  }

  async delete(id: string): Promise<void> {
    const variant = await this.prisma.productVariant.findUnique({
      where: { id },
    });

    if (!variant) {
      throw new NotFoundException('Product variant not found');
    }

    await this.prisma.productVariant.delete({
      where: { id },
    });
  }

  private mapToResponseDto(variant: any): ProductVariantResponseDto {
    return {
      id: variant.id,
      productId: variant.productId,
      colorId: variant.colorId,
      sizeId: variant.sizeId,
      sku: variant.sku,
      barcode: variant.barcode || undefined,
      retailPrice: variant.retailPrice.toString(),
      wholesalePrice: variant.wholesalePrice.toString(),
      active: variant.active,
      createdAt: variant.createdAt,
      updatedAt: variant.updatedAt,
    };
  }
}
