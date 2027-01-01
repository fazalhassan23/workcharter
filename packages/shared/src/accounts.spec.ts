import { describe, expect, it } from 'vitest';
import { changePasswordSchema, createUserSchema } from './accounts.js';

describe('createUserSchema', () => {
  it('treats email addresses as case insensitive', () => {
    const user = createUserSchema.parse({
      name: ' Dana ',
      email: ' Dana@Example.COM ',
      role: 'MEMBER',
    });

    expect(user).toEqual({ name: 'Dana', email: 'dana@example.com', role: 'MEMBER' });
  });
});

describe('changePasswordSchema', () => {
  it('rejects the password already in use', () => {
    const password = 'correct horse battery';

    const result = changePasswordSchema.safeParse({
      currentPassword: password,
      newPassword: password,
    });

    expect(result.success).toBe(false);
  });

  it('rejects a short password', () => {
    const result = changePasswordSchema.safeParse({ currentPassword: 'old', newPassword: 'short' });

    expect(result.success).toBe(false);
  });
});
