import type { NotificationKind } from '@workcharter/shared';
import type { Prisma, Visibility } from '../generated/prisma/client.js';
import { viewersOf } from '../projects/permissions.js';
import { mentionedIn } from './mentions.js';

export async function watch(
  transaction: Prisma.TransactionClient,
  itemId: string,
  userIds: string[],
): Promise<void> {
  await transaction.watcher.createMany({
    data: userIds.map((userId) => ({ itemId, userId })),
    skipDuplicates: true,
  });
}

interface Event {
  project: { id: string; visibility: Visibility };
  itemId: string;
  actorId: string;
  /** People newly given the item. */
  assigned?: string[];
  /** Text that may name people, and what it said before. */
  text?: string;
  textBefore?: string;
  /** What to tell the watchers, if anything. */
  watchers?: NotificationKind;
}

/**
 * Tells each person once, about the thing that concerns them most. Nobody hears about
 * their own actions, or about projects they cannot see.
 */
export async function announce(
  transaction: Prisma.TransactionClient,
  { project, itemId, actorId, assigned = [], text, textBefore = '', watchers }: Event,
): Promise<void> {
  const viewers = await transaction.user.findMany({
    where: viewersOf(project),
    select: { id: true, name: true },
  });
  const before = new Set(mentionedIn(textBefore, viewers));
  const mentioned = mentionedIn(text ?? '', viewers).filter((id) => !before.has(id));
  await watch(transaction, itemId, [...assigned, ...mentioned]);

  const kinds = new Map<string, NotificationKind>();
  if (watchers) {
    const watching = await transaction.watcher.findMany({ where: { itemId } });
    for (const { userId } of watching) kinds.set(userId, watchers);
  }
  for (const id of assigned) kinds.set(id, 'ASSIGNED');
  for (const id of mentioned) kinds.set(id, 'MENTIONED');
  kinds.delete(actorId);

  const visible = new Set(viewers.map(({ id }) => id));
  await transaction.notification.createMany({
    data: [...kinds]
      .filter(([userId]) => visible.has(userId))
      .map(([userId, kind]) => ({ userId, actorId, itemId, kind })),
  });
}
