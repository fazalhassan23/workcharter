import type { Prisma, ProjectRole, User, Visibility } from '../generated/prisma/client.js';

/** The projects a person is allowed to know about. */
export function visibleTo(user: User): Prisma.ProjectWhereInput {
  if (user.role === 'ADMIN') return {};
  const joined: Prisma.ProjectWhereInput = { members: { some: { userId: user.id } } };
  return user.role === 'GUEST' ? joined : { OR: [{ visibility: 'ORGANISATION' }, joined] };
}

/** Guests look but do not change anything. */
export function canEdit(user: User): boolean {
  return user.role !== 'GUEST';
}

export function canManage(user: User, projectRole: ProjectRole | undefined): boolean {
  return user.role === 'ADMIN' || (user.role === 'MEMBER' && projectRole === 'LEAD');
}

/** Who can be given work in a project. */
export function assignableIn(project: {
  id: string;
  visibility: Visibility;
}): Prisma.UserWhereInput {
  const working: Prisma.UserWhereInput = { active: true, role: { not: 'GUEST' } };
  if (project.visibility === 'ORGANISATION') return working;
  return {
    ...working,
    OR: [{ role: 'ADMIN' }, { memberships: { some: { projectId: project.id } } }],
  };
}

/** Who can see a project, and so be told about what happens in it. */
export function viewersOf(project: { id: string; visibility: Visibility }): Prisma.UserWhereInput {
  const named: Prisma.UserWhereInput[] = [
    { role: 'ADMIN' },
    { memberships: { some: { projectId: project.id } } },
  ];
  if (project.visibility === 'ORGANISATION') named.push({ role: 'MEMBER' });
  return { active: true, OR: named };
}
