import { z } from 'zod';
import { isoDate } from './date.js';
import { fieldValueSchema } from './fields.js';
import { personSchema } from './projects.js';

/**
 * Every installation has these. Only epics behave differently: they group other items.
 * A type an admin adds behaves like a task.
 */
export const builtInTypeSchema = z.enum(['EPIC', 'STORY', 'TASK', 'BUG']);
export type BuiltInType = z.infer<typeof builtInTypeSchema>;

/** A built-in type, or the name of one an admin added. */
export const itemTypeSchema = z.string().min(1).max(30);
export type ItemType = z.infer<typeof itemTypeSchema>;

export const customTypeSchema = z.object({ id: z.uuid(), name: z.string() });
export type CustomType = z.infer<typeof customTypeSchema>;

export const createTypeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter a name')
    .max(30, 'Use 30 characters or fewer')
    .refine(
      (name) => !builtInTypeSchema.options.some((type) => type === name.toUpperCase()),
      'There is a type with this name already',
    ),
});
export type CreateTypeInput = z.infer<typeof createTypeSchema>;

export const prioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);
export type Priority = z.infer<typeof prioritySchema>;

/** Days a deleted item can still be restored. */
export const RESTORE_DAYS = 30;

const title = z.string().trim().min(1, 'Enter a title').max(255, 'Use 255 characters or fewer');
const description = z.string().max(20_000, 'Use 20,000 characters or fewer');
const date = isoDate.nullable();
const labels = z
  .array(z.string().trim().min(1).max(50, 'Keep labels to 50 characters or fewer'))
  .max(20, 'Use 20 labels or fewer')
  .transform((all) => [...new Set(all)].toSorted());
const assigneeIds = z
  .array(z.uuid())
  .max(20, 'Choose 20 people or fewer')
  .transform((all) => [...new Set(all)]);

export const createItemSchema = z.object({
  title,
  type: itemTypeSchema.default('TASK'),
  /** The epic the item belongs to, or the item it is a sub-item of. */
  parentKey: z.string().optional(),
});
export type CreateItemInput = z.input<typeof createItemSchema>;

export const updateItemSchema = z
  .object({
    title,
    type: itemTypeSchema,
    parentKey: z.string().nullable(),
    statusId: z.uuid(),
    priority: prioritySchema,
    startDate: date,
    dueDate: date,
    labels,
    assigneeIds,
    points: z
      .number('Enter a number')
      .int('Use a whole number')
      .min(0, 'Use 0 or more')
      .max(999, 'Use 999 or fewer')
      .nullable(),
    sprintId: z.uuid().nullable(),
    /** Only the fields being changed, by field id. Null clears one. */
    custom: z.record(z.uuid(), fieldValueSchema.nullable()),
    description,
    /** The version the description was edited from, so nobody's text is lost. */
    descriptionVersion: z.number().int(),
  })
  .partial()
  .refine((input) => input.description === undefined || input.descriptionVersion !== undefined, {
    path: ['descriptionVersion'],
    message: 'Send the version of the description you changed',
  });
export type UpdateItemInput = z.input<typeof updateItemSchema>;

export const moveItemSchema = z.object({
  statusId: z.uuid().optional(),
  /** The item it should come after. Null puts it first. */
  afterKey: z.string().nullable(),
});
export type MoveItemInput = z.infer<typeof moveItemSchema>;

export const itemRefSchema = z.object({
  key: z.string(),
  title: z.string(),
  type: itemTypeSchema,
});
export type ItemRef = z.infer<typeof itemRefSchema>;

/** An open item given to the person asking, wherever it is. */
export const myItemSchema = itemRefSchema.extend({
  projectName: z.string(),
  statusName: z.string(),
  priority: prioritySchema,
  dueDate: z.string().nullable(),
});
export type MyItem = z.infer<typeof myItemSchema>;

export const itemSummarySchema = itemRefSchema.extend({
  statusId: z.string(),
  priority: prioritySchema,
  assignees: z.array(personSchema),
  startDate: z.string().nullable(),
  dueDate: z.string().nullable(),
  labels: z.array(z.string()),
  points: z.number().nullable(),
  sprintId: z.string().nullable(),
  custom: z.record(z.string(), fieldValueSchema),
  parent: itemRefSchema.nullable(),
  /** Progress of the items directly below this one. */
  children: z.object({ done: z.number(), total: z.number() }),
});
export type ItemSummary = z.infer<typeof itemSummarySchema>;

export const itemSchema = itemSummarySchema.extend({
  description: z.string(),
  descriptionVersion: z.number(),
  reporter: personSchema,
  /** Names of the people chosen in person fields. */
  fieldPeople: z.array(personSchema),
  childItems: z.array(itemSummarySchema),
});
export type Item = z.infer<typeof itemSchema>;

export const deletedItemSchema = itemRefSchema.extend({ deletedAt: z.string() });
export type DeletedItem = z.infer<typeof deletedItemSchema>;

export const itemEventSchema = z.object({
  id: z.string(),
  actor: z.string(),
  field: z.string(),
  oldValue: z.string().nullable(),
  newValue: z.string().nullable(),
  createdAt: z.string(),
});
export type ItemEvent = z.infer<typeof itemEventSchema>;

/** Items sent at a time. Clients ask for the next page with `?after=`. */
export const ITEM_PAGE = 200;
export const itemPageSchema = z.object({
  items: z.array(itemSummarySchema),
  /** The key to ask for more after, or null at the end. */
  next: z.string().nullable(),
});
export type ItemPage = z.infer<typeof itemPageSchema>;

export const HISTORY_PAGE = 50;
export const historyPageSchema = z.object({
  events: z.array(itemEventSchema),
  next: z.string().nullable(),
});
export type HistoryPage = z.infer<typeof historyPageSchema>;
