import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';

const BATCH = 500;
const person = { select: { email: true } } as const;

/**
 * Everything the organisation has entered, as one JSON document. Passwords, sessions and
 * notifications are left out, and attached files are listed but not included: the backup
 * command carries those.
 */
@Injectable()
export class OrganisationExportService {
  constructor(private readonly database: DatabaseService) {}

  /** Written piece by piece, so that a large installation is never all in memory. */
  async *json(): AsyncGenerator<string> {
    const { client } = this.database;
    const [settings, users, spaces, itemTypes, projects] = await Promise.all([
      client.settings.findUnique({ where: { id: 1 } }),
      client.user.findMany({
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          active: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'asc' },
      }),
      client.space.findMany({ orderBy: { name: 'asc' } }),
      client.itemType.findMany({ orderBy: { name: 'asc' } }),
      client.project.findMany({
        include: {
          members: { select: { userId: true, role: true } },
          statuses: {
            include: { movesFrom: { select: { toId: true, required: true } } },
            orderBy: { position: 'asc' },
          },
          fields: { orderBy: { position: 'asc' } },
          sprints: {
            include: {
              snapshots: {
                select: { itemId: true, scope: true, remaining: true, createdAt: true },
              },
            },
          },
          views: true,
        },
        orderBy: { key: 'asc' },
      }),
    ]);
    const head = {
      exportedAt: new Date(),
      organisationName: settings?.organisationName,
      users,
      spaces,
      itemTypes,
      projects,
    };
    yield `${JSON.stringify(head).slice(0, -1)},"items":[`;

    let after: string | undefined;
    let separator = '';
    for (;;) {
      const items = await client.item.findMany({
        where: after ? { id: { gt: after } } : {},
        include: {
          assignees: { select: { userId: true } },
          watchers: { select: { userId: true } },
          comments: {
            select: { authorId: true, body: true, createdAt: true, editedAt: true },
            orderBy: { createdAt: 'asc' },
          },
          attachments: {
            select: { id: true, uploaderId: true, name: true, size: true, createdAt: true },
          },
          events: {
            select: {
              actor: person,
              field: true,
              oldValue: true,
              newValue: true,
              createdAt: true,
            },
            orderBy: { id: 'asc' },
          },
        },
        orderBy: { id: 'asc' },
        take: BATCH,
      });
      for (const item of items) {
        yield separator + JSON.stringify(item);
        separator = ',';
      }
      if (items.length < BATCH) break;
      after = items.at(-1)?.id;
    }
    yield ']}';
  }
}
