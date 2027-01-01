import { REQUIRABLE } from '@workcharter/shared';
import { invalidField } from '../common/errors.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { Access } from '../projects/access.service.js';
import type { CustomValues } from './custom-values.js';
import type { Changes, Current } from './update.service.js';

/**
 * Refuses a status change the workflow does not allow. What a move requires is judged on
 * the item as it will be, so it can be filled in and moved in one save.
 */
export async function checkMove(
  transaction: Prisma.TransactionClient,
  project: Access['project'],
  item: Current,
  changes: Changes,
  custom: CustomValues,
): Promise<void> {
  const to = project.statuses.find((status) => status.id === changes.statusId);
  if (!to || to.id === item.statusId) return;

  const rule = await transaction.transition.findUnique({
    where: { fromId_toId: { fromId: item.statusId, toId: to.id } },
  });
  if (!rule) {
    if (!project.restrictMoves) return;
    throw invalidField('statusId', `Items cannot move from ${item.status.name} to ${to.name}`);
  }

  const has: Record<string, boolean> = {
    ASSIGNEE: (changes.assigneeIds ?? item.assignees).length > 0,
    DUE_DATE: (changes.dueDate === undefined ? item.dueDate : changes.dueDate) !== null,
    DESCRIPTION: (changes.description ?? item.description).trim() !== '',
  };
  const names: Record<string, string> = { ...REQUIRABLE };
  for (const field of project.fields) {
    has[field.id] = custom[field.id] !== undefined && custom[field.id] !== false;
    names[field.id] = field.name;
  }

  const missing = rule.required.filter((need) => !has[need]).map((need) => names[need]);
  if (missing.length > 0) {
    throw invalidField('statusId', `Fill in ${missing.join(', ')} before moving to ${to.name}`);
  }
}
