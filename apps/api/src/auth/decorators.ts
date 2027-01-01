import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Request } from 'express';
import type { User } from '../generated/prisma/client.js';

export type AuthenticatedRequest = Request & { user?: User };

export const IS_PUBLIC = 'auth:public';
export const IS_ADMIN_ONLY = 'auth:admin';
export const ALLOWS_TEMPORARY_PASSWORD = 'auth:temporary-password';

/** Open to people who are not signed in. Everything else requires a session. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

export const AdminOnly = () => SetMetadata(IS_ADMIN_ONLY, true);

/** Usable before a temporary password has been replaced. */
export const AllowTemporaryPassword = () => SetMetadata(ALLOWS_TEMPORARY_PASSWORD, true);

export const CurrentUser = createParamDecorator((_: unknown, context: ExecutionContext): User => {
  const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
  if (!user) throw new Error('CurrentUser cannot be used on a public route');
  return user;
});
