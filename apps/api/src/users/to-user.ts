import type { User } from '@workcharter/shared';
import type { User as UserRecord } from '../generated/prisma/client.js';

/** Picks the fields that may leave the server. */
export function toUser({ id, name, email, role, active, mustChangePassword }: UserRecord): User {
  return { id, name, email, role, active, mustChangePassword };
}
