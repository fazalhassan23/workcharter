import { hashPassword, temporaryPassword } from '../auth/password.js';
import type { DatabaseService } from '../database/database.service.js';

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const normalised = (email: string) => email.trim().toLowerCase();

/** Everything held about one person, or null when nobody has this address. */
export async function exportUser(database: DatabaseService, email: string) {
  const user = await database.client.user.findUnique({
    where: { email: normalised(email) },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      active: true,
      createdAt: true,
      memberships: { select: { role: true, project: { select: { key: true, name: true } } } },
      reportedItems: { select: { title: true, number: true, project: { select: { key: true } } } },
      assignments: {
        select: {
          item: { select: { title: true, number: true, project: { select: { key: true } } } },
        },
      },
      comments: { select: { body: true, createdAt: true, editedAt: true } },
      attachments: { select: { name: true, size: true, createdAt: true } },
      savedViews: { select: { name: true, query: true, shared: true } },
    },
  });
  if (!user) return null;

  // item history ids are big integers, which JSON cannot carry
  const changes = await database.client.itemEvent.findMany({
    where: { actorId: user.id },
    select: { field: true, oldValue: true, newValue: true, createdAt: true },
    orderBy: { id: 'asc' },
  });
  return { ...user, changes };
}

/**
 * Removes what identifies a person and closes the account. Their items and comments stay,
 * under a placeholder name, so that the team's record still makes sense. Returns that
 * name, or null when nobody has this address.
 */
export async function eraseUser(database: DatabaseService, email: string): Promise<string | null> {
  return database.client.$transaction(async (transaction) => {
    const user = await transaction.user.findUnique({ where: { email: normalised(email) } });
    if (!user) return null;

    const admins = await transaction.user.findMany({ where: { role: 'ADMIN', active: true } });
    if (admins.length === 1 && admins[0]?.id === user.id) {
      throw new Error('This is the only active admin. Make someone else an admin first.');
    }

    const placeholder = `Removed person ${user.id.slice(0, 8)}`;
    // history keeps names as text, in the assignee lists and in fields that choose a person
    const fields = await transaction.field.findMany({ where: { type: 'PERSON' } });
    const events = await transaction.itemEvent.findMany({
      where: {
        field: { in: ['assignees', ...fields.map((field) => field.name)] },
        OR: [{ oldValue: { contains: user.name } }, { newValue: { contains: user.name } }],
      },
    });
    // a whole name in the list, which may itself contain a comma
    const listed = new RegExp(`(?<=^|, )${escaped(user.name)}(?=, |$)`, 'g');
    const rename = (value: string | null) => value?.replace(listed, () => placeholder) ?? null;
    for (const { id, oldValue, newValue } of events) {
      await transaction.itemEvent.update({
        where: { id },
        data: { oldValue: rename(oldValue), newValue: rename(newValue) },
      });
    }

    await transaction.user.update({
      where: { id: user.id },
      data: {
        name: placeholder,
        email: `removed-${user.id}@removed.invalid`,
        // sign-in has to be able to check it, and nobody knows what it is a hash of
        passwordHash: await hashPassword(temporaryPassword()),
        active: false,
        role: 'MEMBER',
        sessions: { deleteMany: {} },
        memberships: { deleteMany: {} },
        savedViews: { deleteMany: { shared: false } },
      },
    });
    await transaction.watcher.deleteMany({ where: { userId: user.id } });
    await transaction.notification.deleteMany({ where: { userId: user.id } });
    return placeholder;
  });
}
