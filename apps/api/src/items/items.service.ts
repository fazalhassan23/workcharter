import { Injectable, NotFoundException } from '@nestjs/common';
import {
  type CreateItemInput,
  type DeletedItem,
  type Item,
  type ItemPage,
  type ItemRef,
  RESTORE_DAYS,
  HISTORY_PAGE,
  type HistoryPage,
  ITEM_PAGE,
} from '@workcharter/shared';
import { invalidField } from '../common/errors.js';
import { DatabaseService } from '../database/database.service.js';
import type { Prisma, User } from '../generated/prisma/client.js';
import { checkType } from '../item-types/check-type.js';
import { ProjectAccess } from '../projects/access.service.js';
import { readValues } from './custom-values.js';
import { itemInclude, summaryInclude, toItem, toRef, toSummary } from './item-record.js';
import { recordSnapshots } from '../sprints/snapshots.js';
import { findInProject, liveItem, lockProject, parseItemKey } from './lookup.js';
import { placementProblem } from './placement.js';
import { SharedPages } from './shared-pages.js';

/** Items that stand on their own in a project, which is all but sub-items. */
const notSubItem: Prisma.ItemWhereInput = {
  OR: [{ parentId: null }, { parent: { type: 'EPIC' } }],
};

@Injectable()
export class ItemsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly access: ProjectAccess,
    private readonly pages: SharedPages,
  ) {}

  /** A page of the project in manual order, starting after the item with that key. */
  async list(user: User, projectKey: string, after?: string): Promise<ItemPage> {
    const { project } = await this.access.find(user, projectKey);
    // what a page holds is the same for everyone who may see the project
    return this.pages.read(project.key, after ?? '', () => this.readPage(project.id, after));
  }

  private async readPage(projectId: string, after?: string): Promise<ItemPage> {
    const items = await this.database.client.item.findMany({
      where: {
        projectId,
        deletedAt: null,
        AND: [notSubItem, after ? await this.after(projectId, after) : {}],
      },
      include: summaryInclude,
      orderBy: [{ position: 'asc' }, { number: 'asc' }],
      // one more than a page, to know whether there is another
      take: ITEM_PAGE + 1,
    });
    const page = items.slice(0, ITEM_PAGE).map(toSummary);
    return { items: page, next: items.length > ITEM_PAGE ? (page.at(-1)?.key ?? null) : null };
  }

  /** What follows an item, which still counts if it has just been deleted. */
  private async after(projectId: string, itemKey: string): Promise<Prisma.ItemWhereInput> {
    const { number } = parseItemKey(itemKey);
    const item = await this.database.client.item.findUnique({
      where: { projectId_number: { projectId, number } },
    });
    if (!item) throw new NotFoundException();
    const { position } = item;
    return { OR: [{ position: { gt: position } }, { position, number: { gt: number } }] };
  }

  async reorder(user: User, itemKey: string, afterKey: string | null): Promise<void> {
    const { projectKey, number } = parseItemKey(itemKey);
    const { project } = await this.access.findForEditing(user, projectKey);

    await this.database.client.$transaction(async (transaction) => {
      await lockProject(transaction, project.id);
      const item = await transaction.item.findFirst({
        where: { projectId: project.id, number, deletedAt: null },
      });
      if (!item) throw new NotFoundException();
      const after = afterKey ? await findInProject(transaction, project, afterKey) : null;
      if (after?.id === item.id) return;

      let position: number;
      if (after) {
        await transaction.item.updateMany({
          where: { projectId: project.id, position: { gt: after.position } },
          data: { position: { increment: 1 } },
        });
        position = after.position + 1;
      } else {
        const { _min } = await transaction.item.aggregate({
          where: { projectId: project.id },
          _min: { position: true },
        });
        position = (_min.position ?? 0) - 1;
      }
      await transaction.item.update({ where: { id: item.id }, data: { position } });
    });
  }

  async epics(user: User, projectKey: string): Promise<ItemRef[]> {
    const { project } = await this.access.find(user, projectKey);
    const epics = await this.database.client.item.findMany({
      where: { projectId: project.id, type: 'EPIC', deletedAt: null },
      orderBy: { number: 'asc' },
    });
    return epics.map((epic) => toRef(project.key, epic));
  }

  async create(user: User, projectKey: string, input: CreateItemInput): Promise<Item> {
    const { project } = await this.access.findForEditing(user, projectKey);
    const type = input.type ?? 'TASK';
    const status = project.statuses[0];
    if (!status) throw new Error(`Project ${project.key} has no statuses`);

    const number = await this.database.client.$transaction(async (transaction) => {
      // taking the number locks the project row, so two saves never share one
      const { nextItemNumber } = await transaction.project.update({
        where: { id: project.id },
        data: { nextItemNumber: { increment: 1 } },
      });
      const parent = input.parentKey
        ? await findInProject(transaction, project, input.parentKey)
        : null;
      const problem = placementProblem({ type, hasChildren: false }, parent);
      if (problem) throw invalidField('parentKey', problem);
      await checkType(transaction, type);

      const taken = nextItemNumber - 1;
      const { _max } = await transaction.item.aggregate({
        where: { projectId: project.id },
        _max: { position: true },
      });
      await transaction.item.create({
        data: {
          projectId: project.id,
          number: taken,
          position: (_max.position ?? 0) + 1,
          type,
          title: input.title,
          parentId: parent?.id,
          statusId: status.id,
          reporterId: user.id,
          events: { create: { actorId: user.id, field: 'created' } },
          watchers: { create: { userId: user.id } },
        },
      });
      return taken;
    });

    return this.get(user, `${project.key}-${number}`);
  }

  async get(user: User, itemKey: string): Promise<Item> {
    const { projectKey, number } = parseItemKey(itemKey);
    const { project } = await this.access.find(user, projectKey);
    const item = await this.database.client.item.findFirst({
      where: { projectId: project.id, number, deletedAt: null },
      include: itemInclude,
    });
    if (!item) throw new NotFoundException();

    const values = readValues(item.custom);
    const chosen = project.fields.flatMap((field) =>
      field.type === 'PERSON' ? [String(values[field.id] ?? '')] : [],
    );
    const people = await this.database.client.user.findMany({
      where: { id: { in: chosen.filter(Boolean) } },
      select: { id: true, name: true },
    });
    return toItem(item, people);
  }

  /** Newest first, a page at a time, going back from the event with id `before`. */
  async history(user: User, itemKey: string, before?: string): Promise<HistoryPage> {
    const { projectKey, number } = parseItemKey(itemKey);
    const { project } = await this.access.find(user, projectKey);
    const item = await liveItem(this.database.client, project.id, number);
    const events = await this.database.client.itemEvent.findMany({
      where: { itemId: item.id, id: before ? { lt: BigInt(before) } : undefined },
      include: { actor: { select: { name: true } } },
      orderBy: { id: 'desc' },
      take: HISTORY_PAGE + 1,
    });
    const page = events
      .slice(0, HISTORY_PAGE)
      .map(({ id, actor, field, oldValue, newValue, createdAt }) => ({
        id: String(id),
        actor: actor.name,
        field,
        oldValue,
        newValue,
        createdAt: createdAt.toISOString(),
      }));
    return { events: page, next: events.length > HISTORY_PAGE ? (page.at(-1)?.id ?? null) : null };
  }

  /** Deletes an item with its sub-items. An epic only groups, so its items stay. */
  async remove(user: User, itemKey: string): Promise<void> {
    const { projectKey, number } = parseItemKey(itemKey);
    const { project } = await this.access.findForEditing(user, projectKey);

    await this.database.client.$transaction(async (transaction) => {
      await lockProject(transaction, project.id);
      const item = await transaction.item.findFirst({
        where: { projectId: project.id, number, deletedAt: null },
        include: { children: { where: { deletedAt: null } } },
      });
      if (!item) throw new NotFoundException();

      const ids = [item.id];
      if (item.type !== 'EPIC') ids.push(...item.children.map((child) => child.id));
      // one timestamp for all of them, which is how restore knows they go together
      await transaction.item.updateMany({
        where: { id: { in: ids } },
        data: { deletedAt: new Date() },
      });
      await transaction.itemEvent.createMany({
        data: ids.map((itemId) => ({ itemId, actorId: user.id, field: 'deleted' })),
      });
      await recordSnapshots(transaction, project.id, ids);
    });
  }

  async deleted(user: User, projectKey: string): Promise<DeletedItem[]> {
    const { project } = await this.access.findForEditing(user, projectKey);
    const items = await this.database.client.item.findMany({
      where: { projectId: project.id, deletedAt: { gte: restoreLimit() } },
      include: { parent: true },
      orderBy: { deletedAt: 'desc' },
    });
    return items.flatMap((item) => {
      const { deletedAt, parent } = item;
      // sub-items deleted along with their parent come back with it
      const withParent =
        parent?.type !== 'EPIC' && parent?.deletedAt?.getTime() === deletedAt?.getTime();
      if (!deletedAt || (parent && withParent)) return [];
      return [{ ...toRef(project.key, item), deletedAt: deletedAt.toISOString() }];
    });
  }

  async restore(user: User, itemKey: string): Promise<Item> {
    const { projectKey, number } = parseItemKey(itemKey);
    const { project } = await this.access.findForEditing(user, projectKey);

    await this.database.client.$transaction(async (transaction) => {
      await lockProject(transaction, project.id);
      const item = await transaction.item.findFirst({
        where: { projectId: project.id, number, deletedAt: { gte: restoreLimit() } },
        include: { parent: true, children: true },
      });
      if (!item) throw new NotFoundException();
      if (item.parent?.deletedAt && item.parent.type !== 'EPIC') {
        throw invalidField('parentKey', 'Restore the item this belongs to instead');
      }

      const together = item.children.filter(
        (child) => child.deletedAt?.getTime() === item.deletedAt?.getTime(),
      );
      const ids = [item.id, ...(item.type === 'EPIC' ? [] : together.map((child) => child.id))];
      await transaction.item.updateMany({ where: { id: { in: ids } }, data: { deletedAt: null } });
      await transaction.itemEvent.createMany({
        data: ids.map((itemId) => ({ itemId, actorId: user.id, field: 'restored' })),
      });
      await recordSnapshots(transaction, project.id, ids);
    });

    return this.get(user, itemKey);
  }
}

function restoreLimit(): Date {
  return new Date(Date.now() - RESTORE_DAYS * 24 * 60 * 60 * 1000);
}
