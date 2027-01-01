import { NotFoundException } from '@nestjs/common';
import { invalidField } from '../common/errors.js';
import type { Prisma } from '../generated/prisma/client.js';

export function parseItemKey(itemKey: string): { projectKey: string; number: number } {
  const match = /^([A-Z]{2,10})-(\d{1,9})$/.exec(itemKey.toUpperCase());
  if (!match?.[1]) throw new NotFoundException();
  return { projectKey: match[1], number: Number(match[2]) };
}

export async function liveItem(
  client: Prisma.TransactionClient,
  projectId: string,
  number: number,
) {
  const item = await client.item.findFirst({ where: { projectId, number, deletedAt: null } });
  if (!item) throw new NotFoundException();
  return item;
}

/** Holds off other changes to the project's items until the transaction ends. */
export async function lockProject(
  transaction: Prisma.TransactionClient,
  projectId: string,
): Promise<void> {
  await transaction.$queryRaw`SELECT id FROM projects WHERE id = ${projectId}::uuid FOR UPDATE`;
}

/** An item named as a parent, which has to be a live one in the same project. */
export async function findInProject(
  transaction: Prisma.TransactionClient,
  project: { id: string; key: string },
  itemKey: string,
) {
  const [projectKey, number] = itemKey.toUpperCase().split('-');
  const item =
    projectKey === project.key && Number.isInteger(Number(number))
      ? await transaction.item.findFirst({
          where: { projectId: project.id, number: Number(number), deletedAt: null },
          include: { parent: true },
        })
      : null;
  if (!item) throw invalidField('parentKey', `There is no ${itemKey} in this project`);
  return { ...item, isSubItem: item.parent !== null && item.parent.type !== 'EPIC' };
}
