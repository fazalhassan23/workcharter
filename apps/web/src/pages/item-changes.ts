import type { Item, UpdateItemInput } from '@workcharter/shared';

/**
 * What the form changed, compared with the item it was filled from. Sending only that
 * leaves other people's edits to the other fields alone.
 */
export function changedFields(item: Item, form: FormData): Record<string, unknown> {
  const text = (name: string) => {
    const value = form.get(name);
    return typeof value === 'string' ? value : undefined;
  };
  const values: UpdateItemInput = {};

  const assigneeIds = form.getAll('assigneeIds').filter((id) => typeof id === 'string');
  const before = item.assignees.map(({ id }) => id);
  if (assigneeIds.toSorted().join() !== before.toSorted().join()) values.assigneeIds = assigneeIds;

  const labels = (text('labels') ?? '')
    .split(',')
    .map((label) => label.trim())
    .filter(Boolean);
  if (labels.join() !== item.labels.join()) values.labels = labels;

  // a text box reports line endings as it likes, which is not a change to the text
  const description = text('description')?.replaceAll('\r\n', '\n');
  if (description !== undefined && description !== item.description) {
    values.description = description;
    values.descriptionVersion = item.descriptionVersion;
  }

  const plain = {
    title: item.title,
    type: item.type,
    statusId: item.statusId,
    priority: item.priority,
    startDate: item.startDate ?? '',
    dueDate: item.dueDate ?? '',
    // only offered for items that can belong to an epic
    parentKey: item.parent?.key ?? '',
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
