import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import type { User } from '../generated/prisma/client.js';
import { readValues } from '../items/custom-values.js';
import { toDate } from '../items/item-record.js';
import { ProjectAccess } from '../projects/access.service.js';
import { writeCsv } from './csv.js';

const HEADER = [
  'Key',
  'Type',
  'Title',
  'Status',
  'Priority',
  'Assignees',
  'Reporter',
  'Parent',
  'Sprint',
  'Points',
  'Labels',
  'Start date',
  'Due date',
  'Created',
  'Description',
];

@Injectable()
export class ExportService {
  constructor(
    private readonly database: DatabaseService,
    private readonly access: ProjectAccess,
  ) {}

  /** Every item that is not deleted, with its fields. People appear as email addresses. */
  async csv(user: User, projectKey: string): Promise<string> {
    const { project } = await this.access.findForManaging(user, projectKey);
    const items = await this.database.client.item.findMany({
      where: { projectId: project.id, deletedAt: null },
      include: {
        status: true,
        parent: true,
        sprint: true,
        reporter: true,
        assignees: { include: { user: true } },
      },
      orderBy: { number: 'asc' },
    });
    const people = await this.database.client.user.findMany({
      select: { id: true, email: true },
    });
    const emails = new Map(people.map(({ id, email }) => [id, email]));

    const rows = items.map((item) => {
      const values = readValues(item.custom);
      const custom = project.fields.map((field) => {
        const value = values[field.id];
        if (value === undefined) return '';
        if (field.type === 'PERSON') return emails.get(String(value)) ?? '';
        return Array.isArray(value) ? value.join('; ') : String(value);
      });
      return [
        `${project.key}-${item.number}`,
        item.type,
        item.title,
        item.status.name,
        item.priority,
        item.assignees.map((assignee) => assignee.user.email).join('; '),
        item.reporter.email,
        item.parent && !item.parent.deletedAt ? `${project.key}-${item.parent.number}` : '',
        item.sprint?.name ?? '',
        item.points?.toString() ?? '',
        item.labels.join('; '),
        toDate(item.startDate) ?? '',
        toDate(item.dueDate) ?? '',
        item.createdAt.toISOString(),
        item.description,
        ...custom,
      ];
    });
    return writeCsv([...HEADER, ...project.fields.map((field) => field.name)], rows);
  }
}
