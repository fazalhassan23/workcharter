import type { Item, ItemRef, ItemSummary, Person } from '@workcharter/shared';
import type { Prisma } from '../generated/prisma/client.js';
import { readValues } from './custom-values.js';

const person = { select: { id: true, name: true } } as const;

export const summaryInclude = {
  project: { select: { key: true } },
  parent: true,
  assignees: { include: { user: person }, orderBy: { user: { name: 'asc' } } },
  children: { where: { deletedAt: null }, select: { status: { select: { category: true } } } },
} satisfies Prisma.ItemInclude;

export const itemInclude = {
  ...summaryInclude,
  reporter: person,
  children: {
    where: { deletedAt: null },
    include: { ...summaryInclude, status: true },
    orderBy: { number: 'asc' },
  },
} satisfies Prisma.ItemInclude;

type SummaryRecord = Prisma.ItemGetPayload<{ include: typeof summaryInclude }>;
type ItemRecord = Prisma.ItemGetPayload<{ include: typeof itemInclude }>;

export function toRef(
  projectKey: string,
  { number, title, type }: { number: number; title: string; type: ItemRef['type'] },
): ItemRef {
  return { key: `${projectKey}-${number}`, title, type };
}

export function toSummary(item: SummaryRecord): ItemSummary {
  const { project, parent, children } = item;
  return {
    ...toRef(project.key, item),
    statusId: item.statusId,
    priority: item.priority,
    assignees: item.assignees.map(({ user }) => user),
    startDate: toDate(item.startDate),
    dueDate: toDate(item.dueDate),
    labels: item.labels,
    points: item.points,
    sprintId: item.sprintId,
    custom: readValues(item.custom),
    parent: parent && !parent.deletedAt ? toRef(project.key, parent) : null,
    children: {
      done: children.filter((child) => child.status.category === 'DONE').length,
      total: children.length,
    },
  };
}

export function toItem(item: ItemRecord, fieldPeople: Person[]): Item {
  return {
    ...toSummary(item),
    description: item.description,
    descriptionVersion: item.descriptionVersion,
    reporter: item.reporter,
    fieldPeople,
    childItems: item.children.map(toSummary),
  };
}

/** Start and due dates are calendar days, so they travel without a time or zone. */
export function toDate(value: Date | null): string | null {
  return value ? value.toISOString().slice(0, 10) : null;
}
