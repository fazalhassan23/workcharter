import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PASSWORD_CHANGE_REQUIRED } from '@workcharter/shared';
import {
  ALLOWS_TEMPORARY_PASSWORD,
  type AuthenticatedRequest,
  IS_ADMIN_ONLY,
  IS_PUBLIC,
} from './decorators.js';
import { SessionService } from './session.service.js';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.has(IS_PUBLIC, context)) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = await this.sessions.findUser(request);
    if (!user) throw new UnauthorizedException('Sign in to continue');

    if (user.mustChangePassword && !this.has(ALLOWS_TEMPORARY_PASSWORD, context)) {
      throw new ForbiddenException({
        code: PASSWORD_CHANGE_REQUIRED,
        message: 'Choose a new password to continue',
      });
    }
    if (this.has(IS_ADMIN_ONLY, context) && user.role !== 'ADMIN') {
      throw new NotFoundException();
    }

    request.user = user;
    return true;
  }

  private has(key: string, context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    return this.reflector.getAllAndOverride<boolean | undefined>(key, targets) ?? false;
  }
}
