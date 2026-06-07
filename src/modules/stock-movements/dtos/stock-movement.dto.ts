import {
  IsString,
  IsOptional,
  IsEnum,
  IsDateString,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { InventoryMovementType } from '@prisma/client';

export class StockMovementFilterDto {
  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  storeId?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  variantId?: string;

  @ApiProperty({ enum: InventoryMovementType, required: false })
  @IsEnum(InventoryMovementType)
  @IsOptional()
  type?: InventoryMovementType;

  @ApiProperty({ required: false, description: 'From date (ISO 8601)' })
  @IsDateString()
  @IsOptional()
  from?: string;

  @ApiProperty({ required: false, description: 'To date (ISO 8601)' })
  @IsDateString()
  @IsOptional()
  to?: string;
}

export class StockMovementResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  companyId: string;

  @ApiProperty()
  inventoryId: string;

  @ApiProperty()
  userId: string;

  @ApiProperty({ enum: InventoryMovementType })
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

  // Denormalized fields for convenience
  @ApiProperty({ required: false })
  storeId?: string;

  @ApiProperty({ required: false })
  variantId?: string;
}
