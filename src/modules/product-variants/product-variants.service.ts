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

  private async assertVariantRelations(
    companyId: string,
    productId: string,
    colorId: string,
    sizeId: string,
  ): Promise<{ companyId: string }> {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, companyId },
    });
    if (!product) {
      throw new BadRequestException('Product not found in this company');
    }

    const [color, size] = await Promise.all([
      this.prisma.color.findFirst({ where: { id: colorId, companyId } }),
      this.prisma.size.findFirst({ where: { id: sizeId, companyId } }),
    ]);

    if (!color) {
      throw new BadRequestException('Color not found in this company');
    }
    if (!size) {
      throw new BadRequestException('Size not found in this company');
    }

    return { companyId: product.companyId };
  }

  async create(
    companyId: string,
    createProductVariantDto: CreateProductVariantDto,
  ): Promise<ProductVariantResponseDto> {
    const {
      productId,
      colorId,
      sizeId,
      sku,
      barcode,
      retailPrice,
      wholesalePrice,
      costPrice,
      priceIncludesIgv,
    } = createProductVariantDto;

    await this.assertVariantRelations(companyId, productId, colorId, sizeId);

    const variant = await this.prisma.productVariant.create({
      data: {
        companyId,
        productId,
        colorId,
        sizeId,
        sku,
        barcode,
        retailPrice: new Decimal(retailPrice),
        wholesalePrice: new Decimal(wholesalePrice),
        costPrice: costPrice !== undefined ? new Decimal(costPrice) : null,
        priceIncludesIgv: priceIncludesIgv ?? true,
      },
    });

    return this.mapToResponseDto(variant);
  }

  async findAll(companyId: string): Promise<ProductVariantResponseDto[]> {
    const variants = await this.prisma.productVariant.findMany({
      where: { companyId },
      orderBy: { createdAt: 'desc' },
    });

    return variants.map((variant) => this.mapToResponseDto(variant));
  }

  async findOne(
    id: string,
    companyId: string,
  ): Promise<ProductVariantResponseDto> {
    const variant = await this.prisma.productVariant.findFirst({
      where: { id, companyId },
    });

    if (!variant) {
      throw new NotFoundException('Product variant not found');
    }

    return this.mapToResponseDto(variant);
  }

  async update(
    id: string,
    companyId: string,
    updateProductVariantDto: UpdateProductVariantDto,
  ): Promise<ProductVariantResponseDto> {
    const variant = await this.prisma.productVariant.findFirst({
      where: { id, companyId },
    });

    if (!variant) {
      throw new NotFoundException('Product variant not found');
    }

    const productId = updateProductVariantDto.productId ?? variant.productId;
    const colorId = updateProductVariantDto.colorId ?? variant.colorId;
    const sizeId = updateProductVariantDto.sizeId ?? variant.sizeId;

    if (
      updateProductVariantDto.productId ||
      updateProductVariantDto.colorId ||
      updateProductVariantDto.sizeId
    ) {
      await this.assertVariantRelations(companyId, productId, colorId, sizeId);
    }

    const updateData: Record<string, unknown> = { ...updateProductVariantDto };

    if (updateProductVariantDto.retailPrice !== undefined) {
      updateData.retailPrice = new Decimal(updateProductVariantDto.retailPrice);
    }
    if (updateProductVariantDto.wholesalePrice !== undefined) {
      updateData.wholesalePrice = new Decimal(
        updateProductVariantDto.wholesalePrice,
      );
    }
    if (updateProductVariantDto.costPrice !== undefined) {
      updateData.costPrice = new Decimal(updateProductVariantDto.costPrice);
    }

    delete updateData.productId;

    const updatedVariant = await this.prisma.productVariant.update({
      where: { id },
      data: updateData,
    });

    return this.mapToResponseDto(updatedVariant);
  }

  async deactivate(
    id: string,
    companyId: string,
  ): Promise<ProductVariantResponseDto> {
    const variant = await this.prisma.productVariant.findFirst({
      where: { id, companyId },
    });

    if (!variant) {
      throw new NotFoundException('Product variant not found');
    }

    const updatedVariant = await this.prisma.productVariant.update({
      where: { id },
      data: { active: false },
    });

    return this.mapToResponseDto(updatedVariant);
  }

  private mapToResponseDto(variant: {
    id: string;
    companyId: string;
    productId: string;
    colorId: string;
    sizeId: string;
    sku: string;
    barcode: string | null;
    retailPrice: Decimal;
    wholesalePrice: Decimal;
    costPrice: Decimal | null;
    priceIncludesIgv: boolean;
    active: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): ProductVariantResponseDto {
    return {
      id: variant.id,
      companyId: variant.companyId,
      productId: variant.productId,
      colorId: variant.colorId,
      sizeId: variant.sizeId,
      sku: variant.sku,
      barcode: variant.barcode || undefined,
      retailPrice: variant.retailPrice.toString(),
      wholesalePrice: variant.wholesalePrice.toString(),
      costPrice: variant.costPrice?.toString(),
      priceIncludesIgv: variant.priceIncludesIgv,
      active: variant.active,
      createdAt: variant.createdAt,
      updatedAt: variant.updatedAt,
    };
  }
}
