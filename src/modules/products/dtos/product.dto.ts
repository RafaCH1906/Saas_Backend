import {
  IsString,
  MinLength,
  MaxLength,
  IsOptional,
  IsBoolean,
} from 'class-validator';
import { ApiProperty, PartialType } from '@nestjs/swagger';

export class CreateProductDto {
  @ApiProperty()
  @IsString()
  garmentTypeId: string;

  @ApiProperty()
  @IsString()
  fitTypeId: string;

  @ApiProperty({ example: 'Polo Oversize Classic' })
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  modelName: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ required: false, example: 'NIU' })
  @IsString()
  @IsOptional()
  @MaxLength(10)
  unitCode?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  sunatProductCode?: string;
}

export class UpdateProductDto extends PartialType(CreateProductDto) {
  @ApiProperty({ required: false })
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

  @ApiProperty({ required: false })
  description?: string;

  @ApiProperty()
  unitCode: string;

  @ApiProperty({ required: false })
  sunatProductCode?: string;

  @ApiProperty()
  active: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
