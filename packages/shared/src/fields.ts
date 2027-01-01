import { z } from 'zod';
import { isoDate } from './date.js';

export const fieldTypeSchema = z.enum([
  'TEXT',
  'NUMBER',
  'DATE',
  'SELECT',
  'MULTI_SELECT',
  'CHECKBOX',
  'PERSON',
  'URL',
]);
export type FieldType = z.infer<typeof fieldTypeSchema>;

const fieldName = z.string().trim().min(1, 'Enter a name').max(50, 'Use 50 characters or fewer');
const optionList = z
  .array(z.string().trim().min(1).max(50, 'Keep options to 50 characters or fewer'))
  .max(50, 'Use 50 options or fewer')
  .transform((all) => [...new Set(all)]);

export const hasOptions = (type: FieldType) => type === 'SELECT' || type === 'MULTI_SELECT';

export const createFieldSchema = z
  .object({ name: fieldName, type: fieldTypeSchema, options: optionList.default([]) })
  .refine((field) => !hasOptions(field.type) || field.options.length > 0, {
    path: ['options'],
    message: 'Add at least one option',
  });
export type CreateFieldInput = z.input<typeof createFieldSchema>;

export const updateFieldSchema = z.object({ name: fieldName, options: optionList }).partial();
export type UpdateFieldInput = z.input<typeof updateFieldSchema>;

export const fieldSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: fieldTypeSchema,
  options: z.array(z.string()),
});
export type Field = z.infer<typeof fieldSchema>;

export const fieldValueSchema = z.union([z.string(), z.number(), z.boolean(), z.array(z.string())]);
export type FieldValue = z.infer<typeof fieldValueSchema>;

/** What a value of one particular field has to look like. */
export function valueSchemaFor({ type, options }: Field): z.ZodType<FieldValue> {
  const option = z.string().refine((value) => options.includes(value), 'Choose a listed option');
  const schemas: Record<FieldType, z.ZodType<FieldValue>> = {
    TEXT: z.string().trim().min(1).max(1000, 'Use 1,000 characters or fewer'),
    NUMBER: z.number('Enter a number'),
    DATE: isoDate,
    SELECT: option,
    MULTI_SELECT: z.array(option).min(1),
    CHECKBOX: z.boolean(),
    PERSON: z.uuid('Choose a person'),
    // anything else, such as a javascript: address, would run when clicked
    URL: z.url({ protocol: /^https?$/, error: 'Enter an address starting with http or https' }),
  };
  return schemas[type];
}
