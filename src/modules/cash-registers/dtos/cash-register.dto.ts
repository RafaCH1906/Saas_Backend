import {
  IsString,
  IsNumber,
  Min,
  IsOptional,
  IsEnum,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { CashRegisterStatus } from '@prisma/client';

export class OpenCashRegisterDto {
  @ApiProperty({ example: 'clwxxx...' })
  @IsString()
  storeId: string;

  @ApiProperty({ example: 150.0 })
  @IsNumber()
  @Min(0)
  openingBalance: number;
}

export class CloseCashRegisterDto {
  @ApiProperty({ example: 450.5 })
  @IsNumber()
  @Min(0)
  closingBalance: number;
}

export class CashRegisterResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  companyId: string;

  @ApiProperty()
  storeId: string;

  @ApiProperty()
  userId: string;

  @ApiProperty()
  openingBalance: number;

  @ApiProperty({ required: false })
  closingBalance?: number;

  @ApiProperty({ enum: CashRegisterStatus })
  status: CashRegisterStatus;

  @ApiProperty()
  openedAt: Date;

  @ApiProperty({ required: false })
  closedAt?: Date;

  @ApiProperty({ required: false })
  closedByUserId?: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
