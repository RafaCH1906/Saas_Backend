import {
  IsString,
  IsNumber,
  Min,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { TransferStatus } from '@prisma/client';

export class CreateTransferDto {
  @ApiProperty({ example: 'clwxxx...' })
  @IsString()
  sourceStoreId: string;

  @ApiProperty({ example: 'clwyyy...' })
  @IsString()
  destinationStoreId: string;

  @ApiProperty({ example: 'clwzzz...' })
  @IsString()
  variantId: string;

  @ApiProperty({ example: 10 })
  @IsNumber()
  @Min(1)
  quantity: number;
}

export class TransferResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  companyId: string;

  @ApiProperty()
  sourceStoreId: string;

  @ApiProperty()
  destinationStoreId: string;

  @ApiProperty()
  variantId: string;

  @ApiProperty()
  quantity: number;

  @ApiProperty({ enum: TransferStatus })
  status: TransferStatus;

  @ApiProperty()
  createdById: string;

  @ApiProperty({ required: false })
  resolvedById?: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
