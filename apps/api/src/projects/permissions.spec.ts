import { describe, expect, it } from 'vitest';
import type { User } from '../generated/prisma/client.js';
import { canEdit, canManage, visibleTo } from './permissions.js';

const user = (role: User['role']): User => ({
  id: 'u1',
  name: 'Ada',
  email: 'ada@example.com',
  passwordHash: '',
  role,
  active: true,
  mustChangePassword: false,
  createdAt: new Date(),
});

describe('project permissions', () => {
  it('shows guests only the projects they were added to', () => {
    expect(visibleTo(user('GUEST'))).toEqual({ members: { some: { userId: 'u1' } } });
    expect(visibleTo(user('ADMIN'))).toEqual({});
  });

  it('keeps guests from changing anything', () => {
    expect(canEdit(user('GUEST'))).toBe(false);
    expect(canManage(user('GUEST'), 'LEAD')).toBe(false);
  });

  it('lets project leads and admins manage a project', () => {
    expect(canManage(user('MEMBER'), 'LEAD')).toBe(true);
    expect(canManage(user('MEMBER'), 'MEMBER')).toBe(false);
    expect(canManage(user('MEMBER'), undefined)).toBe(false);
    expect(canManage(user('ADMIN'), undefined)).toBe(true);
  });
});
