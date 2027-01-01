import { z } from 'zod';

/** Rows in one import, which keeps it quick and its error list readable. */
export const IMPORT_ROWS = 1000;

export const importInputSchema = z.object({
  csv: z.string().min(1, 'Choose a file').max(2_000_000, 'Use a file under 2 MB'),
  /** Which column of the file fills each thing, by target. Guessed when left out. */
  mapping: z.record(z.string(), z.string()).optional(),
  /** Only report what would happen. */
  preview: z.boolean().default(true),
});
export type ImportInput = z.input<typeof importInputSchema>;

export const importResultSchema = z.object({
  columns: z.array(z.string()),
  /** Things an item can take from a column. */
  targets: z.array(z.object({ id: z.string(), label: z.string() })),
  mapping: z.record(z.string(), z.string()),
  /** Rows that are, or were, turned into items. */
  ready: z.number(),
  failures: z.array(z.object({ row: z.number(), message: z.string() })),
});
export type ImportResult = z.infer<typeof importResultSchema>;
