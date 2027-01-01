import { z } from 'zod';

export const sprintStateSchema = z.enum(['PLANNED', 'ACTIVE', 'CLOSED']);
export type SprintState = z.infer<typeof sprintStateSchema>;

const name = z.string().trim().min(1, 'Enter a name').max(50, 'Use 50 characters or fewer');
const goal = z.string().trim().max(500, 'Use 500 characters or fewer');

export const createSprintSchema = z.object({ name, goal: goal.default('') });
export type CreateSprintInput = z.input<typeof createSprintSchema>;

export const startSprintSchema = z
  .object({ startDate: z.iso.date('Enter a date'), endDate: z.iso.date('Enter a date') })
  .refine((sprint) => sprint.endDate >= sprint.startDate, {
    path: ['endDate'],
    message: 'The end date is before the start date',
  });
export type StartSprintInput = z.infer<typeof startSprintSchema>;

export const closeSprintSchema = z.object({
  /** Where unfinished items go. Null returns them to the backlog. */
  moveToSprintId: z.uuid().nullable(),
});
export type CloseSprintInput = z.infer<typeof closeSprintSchema>;

export const sprintSchema = z.object({
  id: z.string(),
  name: z.string(),
  goal: z.string(),
  state: sprintStateSchema,
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
  committedPoints: z.number(),
  completedPoints: z.number(),
});
export type Sprint = z.infer<typeof sprintSchema>;

export const burndownDaySchema = z.object({
  date: z.string(),
  /** All points in the sprint that day, and those not yet done. */
  scope: z.number(),
  remaining: z.number(),
});
export type BurndownDay = z.infer<typeof burndownDaySchema>;
