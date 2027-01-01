import { z } from 'zod';
import { itemRefSchema } from './items.js';

export const searchQuerySchema = z
  .string()
  .trim()
  .min(2, 'Type at least 2 characters')
  .max(100, 'Use 100 characters or fewer');

export const searchResultSchema = itemRefSchema.extend({ projectName: z.string() });
export type SearchResult = z.infer<typeof searchResultSchema>;
