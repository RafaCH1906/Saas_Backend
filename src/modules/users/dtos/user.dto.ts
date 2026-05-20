import {
  IsString,
  IsEmail,
  MinLength,
  MaxLength,
  IsOptional,
  IsEnum,
  IsBoolean,
} from 'class-validator';
import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

enum UserRole {
  ADMIN = 'ADMIN',
  VENDEDOR = 'VENDEDOR',
}

export class CreateUserDto {
  @ApiProperty({
    description: 'Username',
    example: 'juan.perez',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  username: string;

  @ApiProperty({
    description: 'Password',
    example: '123456',
  })
  @IsString()
  @MinLength(6)
  @MaxLength(255)
  password: string;

  @ApiProperty({
    description: 'Full name',
    example: 'Juan Perez García',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(255)
  fullName: string;

  @ApiProperty({
    description: 'User role',
    example: 'VENDEDOR',
    enum: ['ADMIN', 'VENDEDOR'],
  })
  @IsEnum(['ADMIN', 'VENDEDOR'])
  role: string;

  @ApiProperty({
    description: 'Store ID (optional, required for VENDEDOR)',
    example: 'clhvxyzabc123',
    required: false,
  })
  @IsString()
  @IsOptional()
  storeId?: string;
}

export class UpdateUserDto extends PartialType(CreateUserDto) {
  @ApiProperty({
    description: 'User active status',
    example: true,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  active?: boolean;
}

export class UserResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  companyId: string;

  @ApiProperty()
  storeId?: string;

  @ApiProperty()
  username: string;

  @ApiProperty()
  fullName: string;

  @ApiProperty()
  role: string;

  @ApiProperty()
  active: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
