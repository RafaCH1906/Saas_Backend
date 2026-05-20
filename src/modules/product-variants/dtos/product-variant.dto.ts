import {
  IsString,
  IsUUID,
  IsOptional,
  IsBoolean,
  IsDecimal,
  IsPositive,
  MinLength,
  MaxLength,
} from 'class-validator';
import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateProductVariantDto {
  @ApiProperty({
    description: 'Product ID',
    example: 'clhvxyzabc123',
  })
  @IsString()
  @IsUUID()
  productId: string;

  @ApiProperty({
    description: 'Color ID',
    example: 'clhvxyzabc124',
  })
  @IsString()
  @IsUUID()
  colorId: string;

  @ApiProperty({
    description: 'Size ID',
    example: 'clhvxyzabc125',
  })
  @IsString()
  @IsUUID()
  sizeId: string;

  @ApiProperty({
    description: 'SKU (unique)',
    example: 'POL-ANG-OVER-BLK-M',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  sku: string;

  @ApiProperty({
    description: 'Barcode',
    example: '7501234567890',
    required: false,
  })
  @IsString()
  @IsOptional()
  barcode?: string;

  @ApiProperty({
    description: 'Retail price',
    example: '59.99',
  })
  @Type(() => String)
  @IsDecimal()
  retailPrice: string;

  @ApiProperty({
    description: 'Wholesale price',
    example: '35.00',
  })
  @Type(() => String)
  @IsDecimal()
  wholesalePrice: string;
}

export class UpdateProductVariantDto extends PartialType(CreateProductVariantDto) {
  @ApiProperty({
    description: 'Variant active status',
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  active?: boolean;
}

export class ProductVariantResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  productId: string;

  @ApiProperty()
  colorId: string;

  @ApiProperty()
  sizeId: string;

  @ApiProperty()
  sku: string;

  @ApiProperty()
  barcode?: string;

  @ApiProperty()
  retailPrice: string;

  @ApiProperty()
  wholesalePrice: string;

  @ApiProperty()
  active: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
