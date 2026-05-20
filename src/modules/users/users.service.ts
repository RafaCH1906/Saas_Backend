import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateUserDto, UpdateUserDto, UserResponseDto } from './dtos/user.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async create(
    companyId: string,
    createUserDto: CreateUserDto,
  ): Promise<UserResponseDto> {
    const { username, password, fullName, role, storeId } = createUserDto;

    const existingUser = await this.prisma.user.findUnique({
      where: { username },
    });

    if (existingUser) {
      throw new BadRequestException('Username already exists');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await this.prisma.user.create({
      data: {
        companyId,
        storeId,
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
    const { password, ...updateData } = updateUserDto;

    const user = await this.prisma.user.findFirst({
      where: { id, companyId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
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
        ...updateData,
        passwordHash,
      },
    });

    return this.mapToResponseDto(updatedUser);
  }

  async delete(id: string, companyId: string): Promise<void> {
    const user = await this.prisma.user.findFirst({
      where: { id, companyId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.prisma.user.delete({
      where: { id },
    });
  }

  private mapToResponseDto(user: any): UserResponseDto {
    return {
      id: user.id,
      companyId: user.companyId,
      storeId: user.storeId || undefined,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
      active: user.active,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
