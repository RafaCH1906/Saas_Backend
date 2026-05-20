import {
  IsString,
  IsUUID,
  IsOptional,
  IsBoolean,
  MinLength,
  MaxLength,
} from 'class-validator';
import { ApiProperty, PartialType } from '@nestjs/swagger';

export class CreateProductDto {
  @ApiProperty({
    description: 'Garment type ID',
    example: 'clhvxyzabc123',
  })
  @IsString()
  @IsUUID()
  garmentTypeId: string;

  @ApiProperty({
    description: 'Fit type ID',
    example: 'clhvxyzabc124',
  })
  @IsString()
  @IsUUID()
  fitTypeId: string;

  @ApiProperty({
    description: 'Model/Design name',
    example: 'Ángel',
  })
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  modelName: string;

  @ApiProperty({
    description: 'Product description',
    example: 'Polera de algodón 100% diseño exclusivo',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;
}

export class UpdateProductDto extends PartialType(CreateProductDto) {
  @ApiProperty({
    description: 'Product active status',
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  active?: boolean;
}

export class ProductResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  companyId: string;

  @ApiProperty()
  garmentTypeId: string;

  @ApiProperty()
  fitTypeId: string;

  @ApiProperty()
  modelName: string;

  @ApiProperty()
  description?: string;

  @ApiProperty()
  active: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
