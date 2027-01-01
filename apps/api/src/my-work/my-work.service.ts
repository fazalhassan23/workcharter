import { Injectable } from '@nestjs/common';
import type { MyItem } from '@workcharter/shared';
import { DatabaseService } from '../database/database.service.js';
import type { User } from '../generated/prisma/client.js';
import { toDate } from '../items/item-record.js';
import { visibleTo } from '../projects/permissions.js';

const LIMIT = 100;

@Injectable()
export class MyWorkService {
  constructor(private readonly database: DatabaseService) {}

  /** What is assigned to someone and not done, the soonest due first. */
  async list(user: User): Promise<MyItem[]> {
    const items = await this.database.client.item.findMany({
      where: {
        deletedAt: null,
        assignees: { some: { userId: user.id } },
        status: { category: { not: 'DONE' } },
        // being assigned does not outlive losing access to the project
        project: visibleTo(user),
      },
      include: { project: true, status: true },
      orderBy: [{ dueDate: { sort: 'asc', nulls: 'last' } }, { createdAt: 'asc' }],
      take: LIMIT,
    });
    return items.map((item) => ({
      key: `${item.project.key}-${item.number}`,
      title: item.title,
      type: item.type,
      projectName: item.project.name,
      statusName: item.status.name,
      priority: item.priority,
      dueDate: toDate(item.dueDate),
    }));
  }
}
