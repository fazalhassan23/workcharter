import { Injectable } from '@nestjs/common';
import type { Notification, Person, Watch } from '@workcharter/shared';
import { DatabaseService } from '../database/database.service.js';
import type { User } from '../generated/prisma/client.js';
import { liveItem, parseItemKey } from '../items/lookup.js';
import { ProjectAccess } from '../projects/access.service.js';
import { viewersOf, visibleTo } from '../projects/permissions.js';
import { watch } from './announce.js';

const SHOWN = 50;

@Injectable()
export class NotificationsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly access: ProjectAccess,
  ) {}

  /** The newest ones, leaving out anything the person can no longer see. */
  async list(user: User): Promise<Notification[]> {
    const notifications = await this.database.client.notification.findMany({
      where: { userId: user.id, item: { deletedAt: null, project: visibleTo(user) } },
      include: { actor: true, item: { include: { project: true } } },
      orderBy: { createdAt: 'desc' },
      take: SHOWN,
    });
    return notifications.map(({ id, kind, actor, item, createdAt, readAt }) => ({
      id,
      kind,
      actor: actor.name,
      itemKey: `${item.project.key}-${item.number}`,
      itemTitle: item.title,
      createdAt: createdAt.toISOString(),
      read: readAt !== null,
    }));
  }

  /** Marks one as read, or all of them. */
  async read(user: User, id?: string): Promise<void> {
    await this.database.client.notification.updateMany({
      where: { userId: user.id, id, readAt: null },
      data: { readAt: new Date() },
    });
  }

  async watching(user: User, itemKey: string): Promise<Watch> {
    const { item } = await this.item(user, itemKey);
    const found = await this.database.client.watcher.findUnique({
      where: { itemId_userId: { itemId: item.id, userId: user.id } },
    });
    return { watching: found !== null };
  }

  async setWatching(user: User, itemKey: string, watching: boolean): Promise<Watch> {
    const { item } = await this.item(user, itemKey);
    if (watching) await watch(this.database.client, item.id, [user.id]);
    else {
      await this.database.client.watcher.deleteMany({
        where: { itemId: item.id, userId: user.id },
      });
    }
    return { watching };
  }

  /** Who can be mentioned on an item. */
  async mentionable(user: User, itemKey: string): Promise<Person[]> {
    const { project } = await this.item(user, itemKey);
    return this.database.client.user.findMany({
      where: viewersOf(project),
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
  }

  private async item(user: User, itemKey: string) {
    const { projectKey, number } = parseItemKey(itemKey);
    const { project } = await this.access.find(user, projectKey);
    return { project, item: await liveItem(this.database.client, project.id, number) };
  }
}
