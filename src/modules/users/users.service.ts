import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateUserDto, UpdateUserDto, UserResponseDto } from './dtos/user.dto';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async create(
    companyId: string,
    createUserDto: CreateUserDto,
  ): Promise<UserResponseDto> {
    const { username, password, fullName, role, storeId } = createUserDto;

    if (role === UserRole.VENDEDOR && !storeId) {
      throw new BadRequestException('VENDEDOR requiere storeId');
    }

    if (role === UserRole.ADMIN && storeId) {
      throw new BadRequestException('ADMIN no debe tener storeId asignado');
    }

    if (storeId) {
      const store = await this.prisma.store.findFirst({
        where: { id: storeId, companyId, active: true },
      });
      if (!store) {
        throw new BadRequestException('Store not found in this company');
      }
    }

    const existingUser = await this.prisma.user.findUnique({
      where: {
        companyId_username: { companyId, username },
      },
    });

    if (existingUser) {
      throw new BadRequestException('Username already exists in this company');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await this.prisma.user.create({
      data: {
        companyId,
        storeId: role === UserRole.VENDEDOR ? storeId : null,
        username,
        passwordHash,
        fullName,
        role,
      },
    });

    return this.mapToResponseDto(user);
  }

  async findAll(companyId: string): Promise<UserResponseDto[]> {
    const users = await this.prisma.user.findMany({
      where: { companyId },
      orderBy: { createdAt: 'desc' },
    });

    return users.map((user) => this.mapToResponseDto(user));
  }

  async findOne(id: string, companyId: string): Promise<UserResponseDto> {
    const user = await this.prisma.user.findFirst({
      where: { id, companyId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.mapToResponseDto(user);
  }

  async update(
    id: string,
    companyId: string,
    updateUserDto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    const { password, role, storeId, ...rest } = updateUserDto;

    const user = await this.prisma.user.findFirst({
      where: { id, companyId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const nextRole = role ?? user.role;
    const nextStoreId =
      storeId !== undefined ? storeId : user.storeId ?? undefined;

    if (nextRole === UserRole.VENDEDOR && !nextStoreId) {
      throw new BadRequestException('VENDEDOR requiere storeId');
    }

    if (nextRole === UserRole.ADMIN && nextStoreId) {
      throw new BadRequestException('ADMIN no debe tener storeId asignado');
    }

    if (nextStoreId) {
      const store = await this.prisma.store.findFirst({
        where: { id: nextStoreId, companyId, active: true },
      });
      if (!store) {
        throw new BadRequestException('Store not found in this company');
      }
    }

    let passwordHash = user.passwordHash;
    if (password) {
      if (password.length < 6) {
        throw new BadRequestException('Password must be at least 6 characters');
      }
      passwordHash = await bcrypt.hash(password, 10);
    }

    const updatedUser = await this.prisma.user.update({
      where: { id },
      data: {
        ...rest,
        role: nextRole,
        storeId: nextRole === UserRole.VENDEDOR ? nextStoreId : null,
        passwordHash,
      },
    });

    return this.mapToResponseDto(updatedUser);
  }

  async deactivate(id: string, companyId: string): Promise<UserResponseDto> {
    const user = await this.prisma.user.findFirst({
      where: { id, companyId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const updatedUser = await this.prisma.user.update({
      where: { id },
      data: { active: false },
    });

    return this.mapToResponseDto(updatedUser);
  }

  private mapToResponseDto(user: {
    id: string;
    companyId: string;
    storeId: string | null;
    username: string;
    fullName: string;
    role: string;
    active: boolean;
    lastLoginAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }): UserResponseDto {
    return {
      id: user.id,
      companyId: user.companyId,
      storeId: user.storeId || undefined,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
      active: user.active,
      lastLoginAt: user.lastLoginAt || undefined,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
