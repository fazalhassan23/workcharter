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
    const [, key, number] = /^([a-z]{2,10})-(\d{1,9})$/i.exec(query) ?? [];

    const named = key
      ? await this.find({
          AND: [permitted, { number: Number(number), project: { key: key.toUpperCase() } }],
        })
      : [];
    const matching = await this.mentioning(permitted, query);

    const found = new Map([...named, ...matching].map((item) => [item.id, item]));
    return [...found.values()].slice(0, LIMIT).map((item) => ({
      key: `${item.project.key}-${item.number}`,
      title: item.title,
      type: item.type,
      projectName: item.project.name,
    }));
  }

  /**
   * One query for each place the words can be. Joined by OR, PostgreSQL cannot use the
   * text indexes and reads every item.
   */
  private async mentioning(permitted: Prisma.ItemWhereInput, words: string) {
    const contains = { contains: words, mode: 'insensitive' } as const;
    const places: Prisma.ItemWhereInput[] = [
      { title: contains },
      { description: contains },
      { comments: { some: { body: contains } } },
    ];
    const lists = await Promise.all(places.map((place) => this.find({ AND: [permitted, place] })));
    const found = new Map(lists.flat().map((item) => [item.id, item]));
    return [...found.values()].toSorted((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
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
