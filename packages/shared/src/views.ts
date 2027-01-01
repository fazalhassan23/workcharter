import { z } from 'zod';

/** Where the server sends word that a project changed. */
export const LIVE_PATH = '/api/v1/live';

export const createViewSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(50, 'Use 50 characters or fewer'),
  query: z.string().max(2000, 'This view has too many filters to save'),
  shared: z.boolean(),
});
export type CreateViewInput = z.infer<typeof createViewSchema>;

export const savedViewSchema = createViewSchema.extend({
  id: z.string(),
  /** Whether the person asking may delete it. */
  canDelete: z.boolean(),
});
export type SavedView = z.infer<typeof savedViewSchema>;
