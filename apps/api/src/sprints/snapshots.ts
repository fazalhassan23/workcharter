import type { Prisma } from '../generated/prisma/client.js';

/**
 * Notes what items now count for in the running sprint, which is what the burndown is
 * drawn from. Call it after anything that may have changed that.
 */
export async function recordSnapshots(
  transaction: Prisma.TransactionClient,
  projectId: string,
  itemIds: string[],
): Promise<void> {
  const sprint = await transaction.sprint.findFirst({
    where: { projectId, state: 'ACTIVE' },
    select: { id: true },
  });
  if (!sprint) return;

  const items = await transaction.item.findMany({
    where: { id: { in: itemIds } },
    include: {
      status: { select: { category: true } },
      sprintSnapshots: { where: { sprintId: sprint.id }, orderBy: { id: 'desc' }, take: 1 },
    },
  });
  const changed = items.flatMap((item) => {
    const counts = item.sprintId === sprint.id && !item.deletedAt;
    const scope = counts ? (item.points ?? 0) : 0;
    const remaining = item.status.category === 'DONE' ? 0 : scope;
    const [last] = item.sprintSnapshots;
    const same = (last?.scope ?? 0) === scope && (last?.remaining ?? 0) === remaining;
    return same ? [] : [{ sprintId: sprint.id, itemId: item.id, scope, remaining }];
  });
  await transaction.sprintSnapshot.createMany({ data: changed });
}
