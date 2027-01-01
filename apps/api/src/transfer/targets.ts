import {
  type Field,
  type FieldValue,
  builtInTypeSchema,
  prioritySchema,
  updateItemSchema,
  valueSchemaFor,
} from '@workcharter/shared';
import { z } from 'zod';
import type { Prisma } from '../generated/prisma/client.js';

interface Person {
  id: string;
  name: string;
  email: string;
}

export interface Context {
  statuses: { id: string; name: string }[];
  /** Types an admin added. */
  types: { name: string }[];
  /** Who can be given work in the project. */
  people: Person[];
}

export type Draft = Omit<
  Prisma.ItemCreateManyInput,
  'projectId' | 'number' | 'position' | 'reporterId' | 'statusId' | 'title'
> & {
  title?: string;
  statusId?: string;
  assigneeIds?: string[];
  custom: Record<string, FieldValue>;
};

export interface Target {
  id: string;
  label: string;
  /** Puts one non-empty cell into the item, or throws why it cannot. */
  read: (cell: string, draft: Draft, context: Context) => void;
}

class Rejected extends Error {}

const list = (cell: string) =>
  cell
    .split(/[;,]/)
    .map((part) => part.trim())
    .filter(Boolean);

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

const { shape } = updateItemSchema;

/** Checks one value with the same rule the item form uses. */
function checked<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new Rejected(result.error.issues[0]?.message);
  return result.data;
}

function person(cell: string, { people }: Context): string {
  const found = people.find((each) => same(each.email, cell) || same(each.name, cell));
  if (!found) throw new Rejected(`Nobody here is called ${cell}`);
  return found.id;
}

const asDay = (cell: string) => new Date(checked(z.iso.date('Enter a date'), cell));

const STANDARD: Target[] = [
  {
    id: 'title',
    label: 'Title',
    read: (cell, draft) => {
      draft.title = checked(shape.title.unwrap(), cell);
    },
  },
  {
    id: 'type',
    label: 'Type',
    read: (cell, draft, { types }) => {
      const type = [...builtInTypeSchema.options, ...types.map(({ name }) => name)].find((option) =>
        same(option, cell),
      );
      if (!type) throw new Rejected(`There is no type called ${cell}`);
      draft.type = type;
    },
  },
  {
    id: 'status',
    label: 'Status',
    read: (cell, draft, { statuses }) => {
      const status = statuses.find((each) => same(each.name, cell));
      if (!status) throw new Rejected(`There is no status called ${cell}`);
      draft.statusId = status.id;
    },
  },
  {
    id: 'priority',
    label: 'Priority',
    read: (cell, draft) => {
      const priority = prioritySchema.options.find((option) => same(option, cell));
      if (!priority) throw new Rejected(`${cell} is not Low, Medium, High or Urgent`);
      draft.priority = priority;
    },
  },
  {
    id: 'assignees',
    label: 'Assignees',
    read: (cell, draft, context) => {
      draft.assigneeIds = [...new Set(list(cell).map((each) => person(each, context)))];
    },
  },
  {
    id: 'points',
    label: 'Points',
    read: (cell, draft) => {
      draft.points = checked(shape.points.unwrap(), Number(cell));
    },
  },
  {
    id: 'labels',
    label: 'Labels',
    read: (cell, draft) => {
      draft.labels = checked(shape.labels.unwrap(), list(cell));
    },
  },
  {
    id: 'startDate',
    label: 'Start date',
    read: (cell, draft) => {
      draft.startDate = asDay(cell);
    },
  },
  {
    id: 'dueDate',
    label: 'Due date',
    read: (cell, draft) => {
      draft.dueDate = asDay(cell);
    },
  },
  {
    id: 'description',
    label: 'Description',
    read: (cell, draft) => {
      draft.description = checked(shape.description.unwrap(), cell);
    },
  },
];

function fromText(field: Field, cell: string, context: Context): unknown {
  if (field.type === 'NUMBER') return Number(cell);
  if (field.type === 'MULTI_SELECT') return list(cell);
  if (field.type === 'PERSON') return person(cell, context);
  if (field.type !== 'CHECKBOX') return cell;
  if (['yes', 'true', '1'].some((word) => same(word, cell))) return true;
  if (['no', 'false', '0'].some((word) => same(word, cell))) return false;
  throw new Rejected(`${field.name} should be yes or no`);
}

export function targetsFor(fields: Field[]): Target[] {
  return [
    ...STANDARD,
    ...fields.map((field): Target => ({
      id: field.id,
      label: field.name,
      read: (cell, draft, context) => {
        const result = valueSchemaFor(field).safeParse(fromText(field, cell, context));
        if (!result.success) {
          throw new Rejected(`${field.name}: ${result.error.issues[0]?.message}`);
        }
        draft.custom[field.id] = result.data;
      },
    })),
  ];
}
