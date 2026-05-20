import { IsString, MinLength, MaxLength, IsOptional } from 'class-validator';
import { ApiProperty, PartialType } from '@nestjs/swagger';

export class CreateStoreDto {
  @ApiProperty({
    description: 'Store name',
    example: 'Tienda Fashion Centro',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(255)
  name: string;

  @ApiProperty({
    description: 'Store address',
    example: 'Av. Javier Prado 123, San Isidro, Lima',
  })
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  address: string;
}

export class UpdateStoreDto extends PartialType(CreateStoreDto) {}

export class StoreResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  companyId: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  address: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
