import {
  IsString,
  IsUUID,
  IsInt,
  IsPositive,
  Min,
  IsOptional,
} from 'class-validator';
import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateInventoryDto {
  @ApiProperty({
    description: 'Product variant ID',
    example: 'clhvxyzabc123',
  })
  @IsString()
  @IsUUID()
  variantId: string;

  @ApiProperty({
    description: 'Store ID',
    example: 'clhvxyzabc124',
  })
  @IsString()
  @IsUUID()
  storeId: string;

  @ApiProperty({
    description: 'Stock quantity',
    example: 50,
  })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  stock: number;

  @ApiProperty({
    description: 'Minimum stock level',
    example: 10,
    required: false,
  })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsOptional()
  minimumStock?: number;
}

export class UpdateInventoryDto extends PartialType(CreateInventoryDto) {}

export class InventoryResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  variantId: string;

  @ApiProperty()
  storeId: string;

  @ApiProperty()
  stock: number;

  @ApiProperty()
  minimumStock: number;

  @ApiProperty()
  updatedAt: Date;
}
