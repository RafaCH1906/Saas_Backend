import {
  IsString,
  IsInt,
  Min,
  IsOptional,
  IsEnum,
  MaxLength,
} from 'class-validator';
import { ApiProperty, PartialType } from '@nestjs/swagger';
import { InventoryMovementType } from '@prisma/client';

export class CreateInventoryDto {
  @ApiProperty()
  @IsString()
  variantId: string;

  @ApiProperty()
  @IsString()
  storeId: string;

  @ApiProperty({ example: 0 })
  @IsInt()
  @Min(0)
  stock: number;

  @ApiProperty({ required: false, example: 5 })
  @IsInt()
  @Min(0)
  @IsOptional()
  minimumStock?: number;
}

export class UpdateInventoryDto {
  @ApiProperty({ required: false })
  @IsInt()
  @Min(0)
  @IsOptional()
  minimumStock?: number;
}

export class StockAdjustmentDto {
  @ApiProperty({ enum: InventoryMovementType })
  @IsEnum(InventoryMovementType)
  type: InventoryMovementType;

  @ApiProperty({
    description:
      'IN/OUT/SALE: cantidad a mover. ADJUST: stock final deseado',
    example: 10,
  })
  @IsInt()
  @Min(1)
  quantity: number;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  notes?: string;
}

export class InventoryResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  companyId: string;

  @ApiProperty()
  variantId: string;

  @ApiProperty()
  storeId: string;

  @ApiProperty()
  stock: number;

  @ApiProperty()
  reservedStock: number;

  @ApiProperty()
  minimumStock: number;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class InventoryMovementResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  companyId: string;

  @ApiProperty()
  inventoryId: string;

  @ApiProperty()
  type: InventoryMovementType;

  @ApiProperty()
  quantityDelta: number;

  @ApiProperty()
  stockBefore: number;

  @ApiProperty()
  stockAfter: number;

  @ApiProperty({ required: false })
  notes?: string;

  @ApiProperty()
  createdAt: Date;
}
