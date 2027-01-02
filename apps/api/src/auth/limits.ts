import type { ExecutionContext } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { AuthenticatedRequest } from './decorators.js';

const MINUTE = 60_000;

/**
 * Requests one account may make per minute, and one address. A whole office can share an
 * address, so it is allowed far more: 200 people at one request a second and a half.
 */
export const API_LIMIT = {
  ttl: MINUTE,
  limit: (context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().user ? 600 : 8000,
};

/** A much lower limit for routes where a password or setup code can be guessed. */
export const GuessingLimit = () => Throttle({ default: { ttl: MINUTE, limit: 10 } });
