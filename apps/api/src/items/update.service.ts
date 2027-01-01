import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { updateItemSchema } from '@workcharter/shared';
import type { z } from 'zod';
import { invalidField } from '../common/errors.js';
import { DatabaseService } from '../database/database.service.js';
import type { Prisma, User } from '../generated/prisma/client.js';
import { type Access, ProjectAccess } from '../projects/access.service.js';
import { announce } from '../notifications/announce.js';
import { assignableIn } from '../projects/permissions.js';
import { toDate } from './item-record.js';
import { customChange } from './custom-values.js';
import { recordSnapshots } from '../sprints/snapshots.js';
import { checkType } from '../item-types/check-type.js';
import { findInProject, lockProject, parseItemKey } from './lookup.js';
import { checkMove } from './moves.js';
import { placementProblem } from './placement.js';

export type Changes = z.output<typeof updateItemSchema>;
type Project = Access['project'];

export const currentInclude = {
  parent: true,
  status: true,
  assignees: { include: { user: true } },
  children: { select: { id: true } },
} satisfies Prisma.ItemInclude;

export type Current = Prisma.ItemGetPayload<{ include: typeof currentInclude }>;

export interface Change {
  field: string;
  oldValue: string | null;
  newValue: string | null;
  data: Prisma.ItemUncheckedUpdateInput;
}

@Injectable()
export class ItemUpdateService {
  constructor(
    private readonly database: DatabaseService,
    private readonly access: ProjectAccess,
  ) {}

  /** Applies what is different and records each of those differences. */
  async update(user: User, itemKey: string, changes: Changes): Promise<void> {
    const { projectKey, number } = parseItemKey(itemKey);
    const { project } = await this.access.findForEditing(user, projectKey);

    await this.database.client.$transaction(async (transaction) => {
      // also means the old values recorded are the ones really being replaced
      await lockProject(transaction, project.id);
      const item = await transaction.item.findFirst({
        where: { projectId: project.id, number, deletedAt: null },
        include: currentInclude,
      });
      if (!item) throw new NotFoundException();

      const custom = await customChange(transaction, project, item, changes);
      await checkMove(transaction, project, item, changes, custom.values);

      const found = [
        ...custom.changes,
        ...plainChanges(item, changes),
        ...descriptionChange(item, changes),
        ...statusChange(project, item, changes),
        ...(await placementChange(transaction, project, item, changes)),
        ...(await assigneeChange(transaction, project, item, changes)),
      ];
      found.push(...(await sprintChange(transaction, project, item, changes, found)));
      if (found.length === 0) return;

      const data: Prisma.ItemUncheckedUpdateInput = {};
      for (const each of found) Object.assign(data, each.data);
      await transaction.item.update({ where: { id: item.id }, data });
      await transaction.itemEvent.createMany({
        data: found.map(({ field, oldValue, newValue }) => ({
          itemId: item.id,
          actorId: user.id,
          field,
          oldValue,
          newValue,
        })),
      });
      await recordSnapshots(transaction, project.id, [item.id]);
      const assigned = new Set(item.assignees.map(({ userId }) => userId));
      const described = found.some(({ field }) => field === 'description');
      await announce(transaction, {
        project,
        itemId: item.id,
        actorId: user.id,
        assigned: (changes.assigneeIds ?? []).filter((id) => !assigned.has(id)),
        text: described ? changes.description : undefined,
        textBefore: item.description,
        watchers: 'CHANGED',
      });
    });
  }
}

function change(
  field: string,
  oldValue: string | null,
  newValue: string | null,
  data: Change['data'],
): Change[] {
  return oldValue === newValue ? [] : [{ field, oldValue, newValue, data }];
}

function plainChanges(item: Current, changes: Changes): Change[] {
  const { title, priority, labels, points, ...dates } = changes;
  const startDate = dates.startDate === undefined ? toDate(item.startDate) : dates.startDate;
  const dueDate = dates.dueDate === undefined ? toDate(item.dueDate) : dates.dueDate;
  if (startDate && dueDate && dueDate < startDate) {
    throw invalidField('dueDate', 'The due date is before the start date');
  }

  return [
    ...(title === undefined ? [] : change('title', item.title, title, { title })),
    ...(priority === undefined ? [] : change('priority', item.priority, priority, { priority })),
    ...(labels === undefined
      ? []
      : change('labels', item.labels.join(', '), labels.join(', '), { labels })),
    ...(points === undefined
      ? []
      : change('points', item.points?.toString() ?? null, points?.toString() ?? null, { points })),
    ...change('start date', toDate(item.startDate), startDate, { startDate: asDate(startDate) }),
    ...change('due date', toDate(item.dueDate), dueDate, { dueDate: asDate(dueDate) }),
  ];
}

function asDate(day: string | null): Date | null {
  return day ? new Date(day) : null;
}

function descriptionChange(item: Current, { description, descriptionVersion }: Changes): Change[] {
  if (description === undefined || description === item.description) return [];
  if (descriptionVersion !== item.descriptionVersion) {
    throw new ConflictException({
      code: 'stale_description',
      message: 'Someone else changed the description. Reload to see it before saving yours.',
    });
  }
  return change('description', item.description, description, {
    description,
    descriptionVersion: { increment: 1 },
  });
}

function statusChange(project: Project, item: Current, { statusId }: Changes): Change[] {
  if (statusId === undefined) return [];
  const status = project.statuses.find(({ id }) => id === statusId);
  if (!status) throw invalidField('statusId', 'Choose a status from this project');
  return change('status', item.status.name, status.name, { statusId });
}

/** Type and parent are checked together, because each limits the other. */
async function placementChange(
  transaction: Prisma.TransactionClient,
  project: Project,
  item: Current,
  { type = item.type, parentKey }: Changes,
): Promise<Change[]> {
  if (type === item.type && parentKey === undefined) return [];

  const keyOf = (parent: { number: number } | null) =>
    parent ? `${project.key}-${parent.number}` : null;
  const newKey = parentKey === undefined ? keyOf(item.parent) : (parentKey?.toUpperCase() ?? null);
  const hasChildren = item.children.length > 0;

  if (item.type === 'EPIC' && type !== 'EPIC' && hasChildren) {
    throw invalidField('type', 'Move its items out before changing the type');
  }
  let parent = null;
  if (newKey && newKey !== keyOf(item.parent)) {
    parent = await findInProject(transaction, project, newKey);
    if (parent.id === item.id) throw invalidField('parentKey', 'An item cannot be inside itself');
  } else if (newKey) {
    parent = item.parent && { ...item.parent, isSubItem: false };
  }
  const problem = placementProblem({ type, hasChildren }, parent);
  if (problem) throw invalidField(parentKey === undefined ? 'type' : 'parentKey', problem);
  if (type !== item.type) await checkType(transaction, type);

  return [
    ...change('type', item.type, type, { type }),
    ...change('parent', keyOf(item.parent), newKey, { parentId: parent?.id ?? null }),
  ];
}

async function assigneeChange(
  transaction: Prisma.TransactionClient,
  project: Project,
  item: Current,
  { assigneeIds }: Changes,
): Promise<Change[]> {
  if (!assigneeIds) return [];
  const current = new Map(item.assignees.map(({ user }) => [user.id, user.name]));

  // people already on the item stay, even if they have since lost access
  const added = assigneeIds.filter((id) => !current.has(id));
  const users = await transaction.user.findMany({
    where: { AND: [{ id: { in: added } }, assignableIn(project)] },
  });
  if (users.length !== added.length) {
    throw invalidField('assigneeIds', 'Choose people who can work on this project');
  }

  const names = new Map([...current, ...users.map((user) => [user.id, user.name] as const)]);
  const list = (ids: Iterable<string>) =>
    Array.from(ids, (id) => names.get(id) ?? '')
      .toSorted()
      .join(', ');

  return change('assignees', list(current.keys()), list(assigneeIds), {
    assignees: { deleteMany: {}, create: assigneeIds.map((userId) => ({ userId })) },
  });
}

/** Epics and sub-items are never in a sprint, so becoming one takes an item out. */
async function sprintChange(
  transaction: Prisma.TransactionClient,
  project: Project,
  item: Current,
  { sprintId }: Changes,
  others: Change[],
): Promise<Change[]> {
  const data: Prisma.ItemUncheckedUpdateInput = {};
  for (const each of others) Object.assign(data, each.data);
  const parentId = data.parentId === undefined ? item.parentId : data.parentId;
  const parent =
    typeof parentId === 'string'
      ? await transaction.item.findUnique({ where: { id: parentId }, select: { type: true } })
      : null;
  const fits = (data.type ?? item.type) !== 'EPIC' && (!parent || parent.type === 'EPIC');

  if (sprintId && !fits) {
    throw invalidField('sprintId', 'Epics and sub-items cannot be put in a sprint');
  }
  const target = fits ? (sprintId === undefined ? item.sprintId : sprintId) : null;
  if (target === item.sprintId) return [];

  const find = (id: string | null) =>
    id ? transaction.sprint.findFirst({ where: { id, projectId: project.id } }) : null;
  const to = await find(target);
  if (target && (!to || to.state === 'CLOSED')) {
    throw invalidField('sprintId', 'Choose a sprint that is still open');
  }
  const from = await find(item.sprintId);
  return change('sprint', from?.name ?? null, to?.name ?? null, { sprintId: target });
}
