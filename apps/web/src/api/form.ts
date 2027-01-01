import { useState } from 'react';
import type { z } from 'zod';
import { ApiError } from './client.js';

/**
 * Checks form values against the schema the server uses, so most mistakes are shown
 * without a request. Errors found by the server are shown against the same fields.
 */
export function useValidatedForm<T>(schema: z.ZodType<T>, serverError: Error | null) {
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});

  function check(values: unknown): T | undefined {
    const result = schema.safeParse(values);
    const found: Record<string, string> = {};
    for (const issue of result.error?.issues ?? []) {
      found[issue.path.join('.')] ??= issue.message;
    }
    setClientErrors(found);
    return result.data;
  }

  const serverErrors = serverError instanceof ApiError ? serverError.fields : {};
  const errors: Record<string, string> = { ...serverErrors, ...clientErrors };
  return { errors, check };
}
