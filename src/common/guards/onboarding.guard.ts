import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class OnboardingGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const apiKey = request.headers['x-onboarding-key'];
    const expected = process.env.ONBOARDING_API_KEY;

    if (!expected || apiKey !== expected) {
      throw new ForbiddenException('Onboarding key inválida o no configurada');
    }

    return true;
  }
}
