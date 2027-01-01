import type { Field, FieldValue, Item, UpdateItemInput } from '@workcharter/shared';
import { splitList } from './labels.js';

/**
 * What the form changed, compared with the item it was filled from. Sending only that
 * leaves other people's edits to the other fields alone.
 */
export function changedFields(
  item: Item,
  fields: Field[],
  form: FormData,
): Record<string, unknown> {
  const text = (name: string) => {
    const value = form.get(name);
    return typeof value === 'string' ? value : undefined;
  };
  const values: UpdateItemInput = {};

  const assigneeIds = form.getAll('assigneeIds').filter((id) => typeof id === 'string');
  const before = item.assignees.map(({ id }) => id);
  if (assigneeIds.toSorted().join() !== before.toSorted().join()) values.assigneeIds = assigneeIds;

  const labels = splitList(text('labels') ?? '');
  if (labels.join() !== item.labels.join()) values.labels = labels;

  // a text box reports line endings as it likes, which is not a change to the text
  const description = text('description')?.replaceAll('\r\n', '\n');
  if (description !== undefined && description !== item.description) {
    values.description = description;
    values.descriptionVersion = item.descriptionVersion;
  }

  const points = text('points');
  if (points !== undefined && points !== String(item.points ?? '')) {
    values.points = points === '' ? null : Number(points);
  }

  const custom = changedValues(item, fields, form);
  if (Object.keys(custom).length > 0) values.custom = custom;

  const plain = {
    title: item.title,
    type: item.type,
    statusId: item.statusId,
    priority: item.priority,
    startDate: item.startDate ?? '',
    dueDate: item.dueDate ?? '',
    // only offered for items that can belong to an epic
    parentKey: item.parent?.key ?? '',
    sprintId: item.sprintId ?? '',
  };
  const changed: Record<string, unknown> = { ...values };
  for (const [name, old] of Object.entries(plain)) {
    const value = text(name);
    if (value === undefined || value === old) continue;
    const emptied = value === '' && name !== 'title';
    changed[name] = emptied ? null : value;
  }
  return changed;
}

function changedValues(item: Item, fields: Field[], form: FormData) {
  const changed: Record<string, FieldValue | null> = {};
  for (const field of fields) {
    const entries = form.getAll(`custom.${field.id}`).filter((entry) => typeof entry === 'string');
    const value = readValue(field, entries);
    const old = item.custom[field.id] ?? (field.type === 'CHECKBOX' ? false : null);
    if (JSON.stringify(value) !== JSON.stringify(old)) changed[field.id] = value;
  }
  return changed;
}

function readValue({ type }: Field, entries: string[]): FieldValue | null {
  if (type === 'CHECKBOX') return entries.length > 0;
  if (type === 'MULTI_SELECT') return entries.length > 0 ? entries : null;
  const [entry] = entries;
  if (!entry) return null;
  return type === 'NUMBER' ? Number(entry) : entry;
}
