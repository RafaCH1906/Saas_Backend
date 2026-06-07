import {
  IsString,
  IsNumber,
  IsArray,
  ValidateNested,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class ReturnItemDto {
  @ApiProperty({ example: 'clwxxx...', description: 'SaleItem ID' })
  @IsString()
  saleItemId: string;

  @ApiProperty({ example: 1 })
  @IsNumber()
  @Min(1)
  quantity: number;
}

export class CreateReturnDto {
  @ApiProperty({ example: 'clwxxx...', description: 'Sale ID' })
  @IsString()
  saleId: string;

  @ApiProperty({ type: [ReturnItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReturnItemDto)
  items: ReturnItemDto[];
}

export class ReturnItemResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  saleItemId: string;

  @ApiProperty()
  quantity: number;

  @ApiProperty()
  refundAmount: number;
}

export class ReturnResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  companyId: string;

  @ApiProperty()
  saleId: string;

  @ApiProperty()
  storeId: string;

  @ApiProperty()
  userId: string;

  @ApiProperty()
  totalAmount: number;

  @ApiProperty({ type: [ReturnItemResponseDto] })
  items: ReturnItemResponseDto[];

  @ApiProperty()
  createdAt: Date;
}
