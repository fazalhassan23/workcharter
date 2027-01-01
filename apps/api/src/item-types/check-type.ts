import { builtInTypeSchema } from '@workcharter/shared';
import { invalidField } from '../common/errors.js';
import type { Prisma } from '../generated/prisma/client.js';

/** Refuses a type that is neither built in nor added by an admin. */
export async function checkType(client: Prisma.TransactionClient, type: string): Promise<void> {
  if (builtInTypeSchema.safeParse(type).success) return;
  if (!(await client.itemType.findUnique({ where: { name: type } }))) {
    throw invalidField('type', 'There is no type with this name');
  }
}
