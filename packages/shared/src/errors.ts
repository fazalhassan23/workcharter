import { z } from 'zod';

export const apiErrorSchema = z.object({
  code: z.string().optional(),
  message: z.string(),
  /** Messages keyed by the input field they belong to. */
  fields: z.record(z.string(), z.string()).optional(),
});
export type ApiErrorBody = z.infer<typeof apiErrorSchema>;

export const PASSWORD_CHANGE_REQUIRED = 'password_change_required';
