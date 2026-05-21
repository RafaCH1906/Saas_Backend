import {
  IsString,
  MinLength,
  MaxLength,
  IsOptional,
  IsBoolean,
  IsNumber,
  Min,
} from 'class-validator';
import { ApiProperty, PartialType } from '@nestjs/swagger';

export class CreateProductVariantDto {
  @ApiProperty()
  @IsString()
  productId: string;

  @ApiProperty()
  @IsString()
  colorId: string;

  @ApiProperty()
  @IsString()
  sizeId: string;

  @ApiProperty({ example: 'POLO-NEG-M' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  sku: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  barcode?: string;

  @ApiProperty({ example: 59.9 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  retailPrice: number;

  @ApiProperty({ example: 45.0 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  wholesalePrice: number;

  @ApiProperty({ required: false })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  costPrice?: number;

  @ApiProperty({ required: false, default: true })
  @IsBoolean()
  @IsOptional()
  priceIncludesIgv?: boolean;
}

export class UpdateProductVariantDto extends PartialType(CreateProductVariantDto) {
  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  active?: boolean;
}

export class ProductVariantResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  companyId: string;

  @ApiProperty()
  productId: string;

  @ApiProperty()
  colorId: string;

  @ApiProperty()
  sizeId: string;

  @ApiProperty()
  sku: string;

  @ApiProperty({ required: false })
  barcode?: string;

  @ApiProperty()
  retailPrice: string;

  @ApiProperty()
  wholesalePrice: string;

  @ApiProperty({ required: false })
  costPrice?: string;

  @ApiProperty()
  priceIncludesIgv: boolean;

  @ApiProperty()
  active: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
