import {
  IsString,
  MinLength,
  MaxLength,
  IsOptional,
  IsBoolean,
  IsEmail,
} from 'class-validator';
import { ApiProperty, PartialType } from '@nestjs/swagger';

export class CreateCustomerDto {
  @ApiProperty({ example: 'DNI', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  documentType?: string;

  @ApiProperty({ example: '12345678', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  documentNumber?: string;

  @ApiProperty({ example: 'Juan Pérez García' })
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  fullName: string;

  @ApiProperty({ example: 'juan.perez@example.com', required: false })
  @IsEmail()
  @IsOptional()
  @MaxLength(255)
  email?: string;

  @ApiProperty({ example: '987654321', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  phone?: string;

  @ApiProperty({ example: 'Av. Larco 456, Miraflores', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  address?: string;
}

export class UpdateCustomerDto extends PartialType(CreateCustomerDto) {
  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  active?: boolean;
}

export class CustomerResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  companyId: string;

  @ApiProperty({ required: false })
  documentType?: string;

  @ApiProperty({ required: false })
  documentNumber?: string;

  @ApiProperty()
  fullName: string;

  @ApiProperty({ required: false })
  email?: string;

  @ApiProperty({ required: false })
  phone?: string;

  @ApiProperty({ required: false })
  address?: string;

  @ApiProperty()
  active: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
