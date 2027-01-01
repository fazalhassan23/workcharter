import { z } from 'zod';

/** A day as `YYYY-MM-DD`. There is no year 0000, and the database refuses one. */
export const isoDate = z.iso
  .date('Enter a date')
  .refine((value) => !value.startsWith('0000'), 'Enter a date');
