import { type Field, type FieldValue, fieldValueSchema, valueSchemaFor } from '@workcharter/shared';
import { z } from 'zod';
import { invalidField } from '../common/errors.js';
import { toField } from '../fields/to-field.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { Access } from '../projects/access.service.js';
import { assignableIn } from '../projects/permissions.js';
import type { Change, Changes, Current } from './update.service.js';

export type CustomValues = Record<string, FieldValue>;

export function readValues(stored: Prisma.JsonValue): CustomValues {
  return z.record(z.string(), fieldValueSchema).parse(stored);
}

/** The item's field values after the update, and what differs from before. */
export async function customChange(
  transaction: Prisma.TransactionClient,
  project: Access['project'],
  item: Current,
  { custom }: Changes,
): Promise<{ values: CustomValues; changes: Change[] }> {
  const values = readValues(item.custom);
  const changes: Change[] = [];

  for (const [fieldId, input] of Object.entries(custom ?? {})) {
    const record = project.fields.find((field) => field.id === fieldId);
    if (!record) throw invalidField('custom', 'This project has no such field');
    const field = toField(record);

    const old = values[fieldId];
    const value = input === null ? null : parse(field, input);
    if (JSON.stringify(old ?? null) === JSON.stringify(value)) continue;

    if (value === null) delete values[fieldId];
    else values[fieldId] = value;
    changes.push({
      field: field.name,
      oldValue: await describe(transaction, project, field, old, false),
      newValue: await describe(transaction, project, field, value ?? undefined, true),
      data: { custom: values },
    });
  }
  return { values, changes };
}

function parse(field: Field, input: FieldValue): FieldValue {
  const result = valueSchemaFor(field).safeParse(input);
  if (!result.success) {
    throw invalidField(`custom.${field.id}`, result.error.issues[0]?.message ?? 'Not valid');
  }
  return result.data;
}

/** A value as the history shows it. A newly chosen person must be able to work here. */
async function describe(
  transaction: Prisma.TransactionClient,
  project: Access['project'],
  field: Field,
  value: FieldValue | undefined,
  isNew: boolean,
): Promise<string | null> {
  if (value === undefined) return null;
  if (field.type === 'CHECKBOX') return value === true ? 'yes' : 'no';
  if (Array.isArray(value)) return value.join(', ');
  if (field.type !== 'PERSON') return String(value);

  const person = await transaction.user.findFirst({
    where: { AND: [{ id: String(value) }, isNew ? assignableIn(project) : {}] },
  });
  if (!person && isNew) {
    throw invalidField(`custom.${field.id}`, 'Choose someone who can work on this project');
  }
  return person?.name ?? null;
}
