import type { NextFunction, Request, Response } from 'express';

/**
 * PostgreSQL text cannot hold the character with code zero, so a request carrying one is
 * turned away here rather than failing inside a query.
 */
export function refuseNullCharacters(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  if (request.originalUrl.includes('%00') || holdsNull(request.body)) {
    response.status(400).json({ message: 'Text cannot contain the null character' });
    return;
  }
  next();
}

export function holdsNull(value: unknown): boolean {
  if (typeof value === 'string') return value.includes('\0');
  if (typeof value !== 'object' || value === null) return false;
  return Object.entries(value).some(([key, inner]) => holdsNull(key) || holdsNull(inner));
}
