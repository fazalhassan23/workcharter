import { z } from 'zod';
import { statusCategorySchema } from './projects.js';

const statusName = z.string().trim().min(1, 'Enter a name').max(50, 'Use 50 characters or fewer');

export const createStatusSchema = z.object({ name: statusName, category: statusCategorySchema });
export type CreateStatusInput = z.infer<typeof createStatusSchema>;

export const updateStatusSchema = z
  .object({
    name: statusName,
    category: statusCategorySchema,
    /** Where it stands in board order, counted from zero. */
    position: z.number().int().min(0),
  })
  .partial();
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;

export const deleteStatusSchema = z.object({ replacementId: z.uuid().optional() });
export type DeleteStatusQuery = z.infer<typeof deleteStatusSchema>;

/** Things every item has that a move can insist on. A field id can be required too. */
export const REQUIRABLE = {
  ASSIGNEE: 'Assignee',
  DUE_DATE: 'Due date',
  DESCRIPTION: 'Description',
};

export const transitionSchema = z.object({
  fromId: z.uuid(),
  toId: z.uuid(),
  required: z.array(z.string()).max(20),
});
export type Transition = z.infer<typeof transitionSchema>;

export const workflowSchema = z.object({
  /** Only the listed moves are allowed. Otherwise any move is. */
  restrictMoves: z.boolean(),
  transitions: z.array(transitionSchema).max(1000),
});
export type Workflow = z.infer<typeof workflowSchema>;
