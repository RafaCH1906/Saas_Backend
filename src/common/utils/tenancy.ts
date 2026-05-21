import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { AuthenticatedRequest } from '../guards/jwt-auth.guard';

export type AuthUser = AuthenticatedRequest['user'];

export function assertVendorStoreAccess(
  user: AuthUser,
  storeId: string,
  message = 'No tienes acceso a este local',
): void {
  if (user.role === UserRole.VENDEDOR && user.storeId !== storeId) {
    throw new ForbiddenException(message);
  }
}

export function throwIfNotFound<T>(entity: T | null, message: string): T {
  if (!entity) {
    throw new NotFoundException(message);
  }
  return entity;
}
