import {
  IsString,
  IsNumber,
  IsOptional,
  IsArray,
  ValidateNested,
  Min,
  IsEnum,
  MinLength,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { PaymentMethod } from '@prisma/client';

export class SaleItemDto {
  @ApiProperty({ example: 'clwxxx...' })
  @IsString()
  variantId: string;

  @ApiProperty({ example: 2 })
  @IsNumber()
  @Min(1)
  quantity: number;
}

export class SalePaymentDto {
  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.CASH })
  @IsEnum(PaymentMethod)
  method: PaymentMethod;

  @ApiProperty({ example: 100.0 })
  @IsNumber()
  @Min(0.01)
  amount: number;
}

export class CreateSaleDto {
  @ApiProperty({ example: 'clwxxx...' })
  @IsString()
  storeId: string;

  @ApiProperty({ example: 'clwxxx...', required: false })
  @IsString()
  @IsOptional()
  customerId?: string;

  @ApiProperty({ type: [SaleItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SaleItemDto)
  items: SaleItemDto[];

  @ApiProperty({ type: [SalePaymentDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SalePaymentDto)
  payments: SalePaymentDto[];

  // Campos SUNAT preparatorios
  @ApiProperty({ example: '03', required: false, description: '01=Factura, 03=Boleta, 00=Sin comprobante' })
  @IsString()
  @IsOptional()
  @MaxLength(2)
  tipoComprobante?: string;

  @ApiProperty({ example: 'B001', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(4)
  serieDocumento?: string;

  @ApiProperty({ example: 124, required: false })
  @IsNumber()
  @IsOptional()
  numeroDocumento?: number;
}

export class SaleItemResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  variantId: string;

  @ApiProperty()
  quantity: number;

  @ApiProperty()
  unitPrice: number;

  @ApiProperty()
  subtotal: number;

  @ApiProperty()
  igv: number;

  @ApiProperty()
  total: number;
}

export class SalePaymentResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: PaymentMethod })
  method: PaymentMethod;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  createdAt: Date;
}

export class SaleResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  companyId: string;

  @ApiProperty()
  storeId: string;

  @ApiProperty()
  userId: string;

  @ApiProperty({ required: false })
  customerId?: string;

  @ApiProperty()
  cashRegisterId: string;

  @ApiProperty()
  totalAmount: number;

  @ApiProperty()
  subtotal: number;

  @ApiProperty()
  igv: number;

  @ApiProperty()
  discount: number;

  @ApiProperty({ required: false })
  tipoComprobante?: string;

  @ApiProperty({ required: false })
  serieDocumento?: string;

  @ApiProperty({ required: false })
  numeroDocumento?: number;

  @ApiProperty({ required: false })
  sunatEstado?: string;

  @ApiProperty({ required: false })
  sunatEnviadoAt?: Date;

  @ApiProperty({ type: [SaleItemResponseDto] })
  items: SaleItemResponseDto[];

  @ApiProperty({ type: [SalePaymentResponseDto] })
  payments: SalePaymentResponseDto[];

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
