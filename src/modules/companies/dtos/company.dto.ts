import {
  IsString,
  MinLength,
  MaxLength,
  Length,
  IsOptional,
  IsBoolean,
  Matches,
} from 'class-validator';
import { ApiProperty, PartialType } from '@nestjs/swagger';

export class CreateCompanyDto {
  @ApiProperty({ example: 'Tiendas Fashion Perú S.A.C.' })
  @IsString()
  @MinLength(3)
  @MaxLength(255)
  legalName: string;

  @ApiProperty({ example: 'Fashion Perú' })
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  tradeName: string;

  @ApiProperty({ example: '20123456789' })
  @IsString()
  @Length(11, 11)
  ruc: string;

  @ApiProperty({ example: 'Av. Javier Prado 123, San Isidro, Lima' })
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  fiscalAddress: string;

  @ApiProperty({ example: '150131' })
  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/)
  ubigeo: string;
}

export class UpdateCompanyDto extends PartialType(CreateCompanyDto) {
  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  active?: boolean;
}

export class CompanyResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  ruc: string;

  @ApiProperty()
  legalName: string;

  @ApiProperty()
  tradeName: string;

  @ApiProperty()
  fiscalAddress: string;

  @ApiProperty()
  ubigeo: string;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  timezone: string;

  @ApiProperty()
  active: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
