import type { Field } from '@workcharter/shared';
import type { Field as FieldRecord } from '../generated/prisma/client.js';

export function toField({ id, name, type, options }: FieldRecord): Field {
  return { id, name, type, options };
}
