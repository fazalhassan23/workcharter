import { Injectable } from '@nestjs/common';
import type { SearchResult } from '@workcharter/shared';
import { DatabaseService } from '../database/database.service.js';
import type { Prisma, User } from '../generated/prisma/client.js';
import { visibleTo } from '../projects/permissions.js';

const LIMIT = 20;

@Injectable()
export class SearchService {
  constructor(private readonly database: DatabaseService) {}

  /** An item named by its key comes first, then newest items that mention the words. */
  async search(user: User, query: string): Promise<SearchResult[]> {
    const permitted: Prisma.ItemWhereInput = { deletedAt: null, project: visibleTo(user) };
    const contains = { contains: query, mode: 'insensitive' } as const;
    const [, key, number] = /^([a-z]{2,10})-(\d{1,9})$/i.exec(query) ?? [];

    const named = key
      ? await this.find({
          AND: [permitted, { number: Number(number), project: { key: key.toUpperCase() } }],
        })
      : [];
    const matching = await this.find({
      AND: [
        permitted,
        {
          OR: [
            { title: contains },
            { description: contains },
            { comments: { some: { body: contains } } },
          ],
        },
      ],
    });

    const found = new Map([...named, ...matching].map((item) => [item.id, item]));
    return [...found.values()].slice(0, LIMIT).map((item) => ({
      key: `${item.project.key}-${item.number}`,
      title: item.title,
      type: item.type,
      projectName: item.project.name,
    }));
  }

  private find(where: Prisma.ItemWhereInput) {
    return this.database.client.item.findMany({
      where,
      include: { project: true },
      orderBy: { createdAt: 'desc' },
      take: LIMIT,
    });
  }
}
