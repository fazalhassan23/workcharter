import { z } from 'zod';

export const roleSchema = z.enum(['ADMIN', 'MEMBER', 'GUEST']);
export type Role = z.infer<typeof roleSchema>;

export const PASSWORD_MIN_LENGTH = 12;

const name = z.string().trim().min(1, 'Enter a name').max(100, 'Use 100 characters or fewer');
const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address'));
const newPassword = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters`)
  .max(128, 'Use 128 characters or fewer');
// longer than any real password, so that hashing cannot be used to tie up the server
const currentPassword = z.string().min(1, 'Enter your password').max(128);

export const setupSchema = z.object({
  code: z.string().trim().min(1, 'Enter the setup code'),
  organisationName: name,
  name,
  email,
  password: newPassword,
});
export type SetupInput = z.infer<typeof setupSchema>;

export const signInSchema = z.object({ email, password: currentPassword });
export type SignInInput = z.infer<typeof signInSchema>;

export const changePasswordSchema = z
  .object({ currentPassword, newPassword })
  .refine((input) => input.newPassword !== input.currentPassword, {
    path: ['newPassword'],
    message: 'Choose a password you are not using now',
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const createUserSchema = z.object({ name, email, role: roleSchema });
export type CreateUserInput = z.infer<typeof createUserSchema>;

export const updateUserSchema = z.object({ name, role: roleSchema, active: z.boolean() }).partial();
export type UpdateUserInput = z.infer<typeof updateUserSchema>;

export const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: roleSchema,
  active: z.boolean(),
  mustChangePassword: z.boolean(),
});
export type User = z.infer<typeof userSchema>;

/** Returned once, when an account is created or its password reset. */
export const issuedPasswordSchema = z.object({
  user: userSchema,
  temporaryPassword: z.string(),
});
export type IssuedPassword = z.infer<typeof issuedPasswordSchema>;

export const setupStatusSchema = z.object({
  required: z.boolean(),
  organisationName: z.string().nullable(),
});
export type SetupStatus = z.infer<typeof setupStatusSchema>;
