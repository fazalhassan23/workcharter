import { z } from 'zod';
import { personSchema } from './projects.js';

export const commentInputSchema = z.object({
  body: z.string().trim().min(1, 'Write something').max(10_000, 'Use 10,000 characters or fewer'),
});
export type CommentInput = z.infer<typeof commentInputSchema>;

export const commentSchema = z.object({
  id: z.string(),
  author: personSchema,
  body: z.string(),
  createdAt: z.string(),
  editedAt: z.string().nullable(),
});
export type Comment = z.infer<typeof commentSchema>;

export const attachmentNameSchema = z
  .string()
  .trim()
  .min(1, 'Name the file')
  .max(255, 'Use a file name of 255 characters or fewer')
  // control characters would break the download header
  .regex(/^\P{Cc}*$/u, 'Use a plain file name');

export const attachmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  size: z.number(),
  uploadedBy: personSchema,
  createdAt: z.string(),
});
export type Attachment = z.infer<typeof attachmentSchema>;
