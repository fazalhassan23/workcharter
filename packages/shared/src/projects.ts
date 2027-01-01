import { z } from 'zod';
import { roleSchema } from './accounts.js';
import { fieldSchema } from './fields.js';

export const templateSchema = z.enum(['SIMPLE', 'KANBAN', 'SCRUM']);
export type Template = z.infer<typeof templateSchema>;

export const visibilitySchema = z.enum(['ORGANISATION', 'PRIVATE']);
export type Visibility = z.infer<typeof visibilitySchema>;

export const projectRoleSchema = z.enum(['LEAD', 'MEMBER']);
export type ProjectRole = z.infer<typeof projectRoleSchema>;

export const statusCategorySchema = z.enum(['TODO', 'IN_PROGRESS', 'DONE']);
export type StatusCategory = z.infer<typeof statusCategorySchema>;

const name = z.string().trim().min(1, 'Enter a name').max(100, 'Use 100 characters or fewer');

export const projectKeySchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{2,10}$/, 'Use 2 to 10 letters');

export const createSpaceSchema = z.object({ name });
export type CreateSpaceInput = z.infer<typeof createSpaceSchema>;

export const createProjectSchema = z.object({
  spaceId: z.uuid('Choose a space'),
  name,
  key: projectKeySchema,
  template: templateSchema,
  visibility: visibilitySchema,
});
export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = z.object({ name, visibility: visibilitySchema }).partial();
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

export const setMemberSchema = z.object({ role: projectRoleSchema });
export type SetMemberInput = z.infer<typeof setMemberSchema>;

export const spaceSchema = z.object({ id: z.string(), name: z.string() });
export type Space = z.infer<typeof spaceSchema>;

export const statusSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: statusCategorySchema,
});
export type Status = z.infer<typeof statusSchema>;

export const projectSchema = z.object({
  key: z.string(),
  name: z.string(),
  visibility: visibilitySchema,
  template: templateSchema,
  space: spaceSchema,
  statuses: z.array(statusSchema),
  fields: z.array(fieldSchema),
  /** Whether the person asking may create and change items. */
  canEdit: z.boolean(),
  /** Whether they may change the project and its members. */
  canManage: z.boolean(),
});
export type Project = z.infer<typeof projectSchema>;

export const personSchema = z.object({ id: z.string(), name: z.string() });
export type Person = z.infer<typeof personSchema>;

export const candidateSchema = personSchema.extend({ role: roleSchema });
export type Candidate = z.infer<typeof candidateSchema>;

export const memberSchema = candidateSchema.extend({ projectRole: projectRoleSchema });
export type Member = z.infer<typeof memberSchema>;
