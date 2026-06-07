import {
  IsString,
  IsNumber,
  Min,
  IsEnum,
  MinLength,
  MaxLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { CashMovementType } from '@prisma/client';

export class CreateCashMovementDto {
  @ApiProperty({ example: 'clwxxx...' })
  @IsString()
  cashRegisterId: string;

  @ApiProperty({ enum: CashMovementType, example: CashMovementType.INCOME })
  @IsEnum(CashMovementType)
  type: CashMovementType;

  @ApiProperty({ example: 50.0 })
  @IsNumber()
  @Min(0.01)
  amount: number;

  @ApiProperty({ example: 'Pago por artículos de limpieza' })
  @IsString()
  @MinLength(3)
  @MaxLength(255)
  concept: string;
}

export class CashMovementResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  cashRegisterId: string;

  @ApiProperty()
  companyId: string;

  @ApiProperty()
  storeId: string;

  @ApiProperty()
  userId: string;

  @ApiProperty({ enum: CashMovementType })
  type: CashMovementType;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  concept: string;

  @ApiProperty()
  createdAt: Date;
}
