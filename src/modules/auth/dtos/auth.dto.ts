import { IsString, Length, MinLength, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({
    description: 'RUC de la empresa (11 dígitos)',
    example: '20123456789',
  })
  @IsString()
  @Length(11, 11)
  ruc: string;

  @ApiProperty({
    description: 'Nombre de usuario dentro de la empresa',
    example: 'mi_usuario_admin',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  username: string;

  @ApiProperty({
    description: 'Contraseña',
    example: '********',
  })
  @IsString()
  @MinLength(6)
  @MaxLength(255)
  password: string;
}

export class AuthResponseDto {
  @ApiProperty()
  accessToken: string;

  @ApiProperty({ example: 'Bearer' })
  tokenType: string;

  @ApiProperty({ example: 3600 })
  expiresIn: number;
}

export class UserProfileDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  username: string;

  @ApiProperty()
  fullName: string;

  @ApiProperty()
  role: string;

  @ApiProperty()
  companyId: string;

  @ApiProperty({ required: false })
  storeId?: string;

  @ApiProperty()
  active: boolean;

  @ApiProperty({ required: false })
  lastLoginAt?: Date;

  @ApiProperty()
  createdAt: Date;
}
