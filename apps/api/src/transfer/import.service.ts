import { Injectable } from '@nestjs/common';
import { type ImportResult, IMPORT_ROWS, type importInputSchema } from '@workcharter/shared';
import type { z } from 'zod';
import { invalidField } from '../common/errors.js';
import { DatabaseService } from '../database/database.service.js';
import { toField } from '../fields/to-field.js';
import type { User } from '../generated/prisma/client.js';
import { lockProject } from '../items/lookup.js';
import { type Access, ProjectAccess } from '../projects/access.service.js';
import { assignableIn } from '../projects/permissions.js';
import { readCsv } from './csv.js';
import { type Context, type Draft, type Target, targetsFor } from './targets.js';

type Input = z.output<typeof importInputSchema>;

interface Row {
  /** Line number as a spreadsheet would show it, the header being 1. */
  row: number;
  cells: string[];
}

@Injectable()
export class ImportService {
  constructor(
    private readonly database: DatabaseService,
    private readonly access: ProjectAccess,
  ) {}

  async import(user: User, projectKey: string, input: Input): Promise<ImportResult> {
    const { project } = await this.access.findForManaging(user, projectKey);
    const { header, rows } = read(input.csv);
    const targets = targetsFor(project.fields.map(toField));
    const mapping = input.mapping ?? guess(header, targets);
    const context = {
      statuses: project.statuses,
      types: await this.database.client.itemType.findMany(),
      people: await this.database.client.user.findMany({
        where: assignableIn(project),
        select: { id: true, name: true, email: true },
      }),
    };
    const chosen = targets.flatMap((target) => {
      const column = header.indexOf(mapping[target.id] ?? '');
      return column === -1 ? [] : [{ target, column }];
    });
    if (!input.preview && !chosen.some(({ target }) => target.id === 'title')) {
      throw invalidField('mapping', 'Choose the column that holds the title');
    }

    const drafts: Draft[] = [];
    const failures: ImportResult['failures'] = [];
    for (const [index, cells] of rows.entries()) {
      const result = toDraft({ row: index + 2, cells }, chosen, context);
      if (typeof result === 'string') failures.push({ row: index + 2, message: result });
      else drafts.push(result);
    }
    if (!input.preview) await this.save(user, project, drafts);

    return {
      columns: header,
      targets: targets.map(({ id, label }) => ({ id, label })),
      mapping,
      ready: drafts.length,
      failures,
    };
  }

  private async save(user: User, project: Access['project'], drafts: Draft[]): Promise<void> {
    const first = project.statuses[0];
    if (!first) throw new Error(`Project ${project.key} has no statuses`);

    await this.database.client.$transaction(
      async (transaction) => {
        await lockProject(transaction, project.id);
        const { nextItemNumber } = await transaction.project.update({
          where: { id: project.id },
          data: { nextItemNumber: { increment: drafts.length } },
        });
        const { _max } = await transaction.item.aggregate({
          where: { projectId: project.id },
          _max: { position: true },
        });
        let number = nextItemNumber - drafts.length;
        let position = _max.position ?? 0;

        for (const { assigneeIds = [], title = '', statusId = first.id, ...draft } of drafts) {
          position += 1;
          await transaction.item.create({
            data: {
              ...draft,
              title,
              statusId,
              projectId: project.id,
              number,
              position,
              reporterId: user.id,
              assignees: { create: assigneeIds.map((userId) => ({ userId })) },
              events: { create: { actorId: user.id, field: 'created' } },
              watchers: { create: { userId: user.id } },
            },
          });
          number += 1;
        }
      },
      { timeout: 60_000 },
    );
  }
}

function read(csv: string) {
  let file;
  try {
    file = readCsv(csv);
  } catch {
    throw invalidField('csv', 'This is not a valid CSV file');
  }
  if (file.rows.length === 0) throw invalidField('csv', 'The file has no rows below its header');
  if (file.rows.length > IMPORT_ROWS) {
    throw invalidField('csv', `Import ${IMPORT_ROWS} rows at a time at most`);
  }
  return file;
}

/** Columns named like what they hold, which is the case for our own export. */
function guess(header: string[], targets: Target[]): Record<string, string> {
  const mapping: Record<string, string> = {};
  for (const { id, label } of targets) {
    const column = header.find((name) => name.trim().toLowerCase() === label.toLowerCase());
    if (column) mapping[id] = column;
  }
  return mapping;
}

/** The item a row describes, or the reason it cannot become one. */
function toDraft(
  { cells }: Row,
  chosen: { target: Target; column: number }[],
  context: Context,
): Draft | string {
  const draft: Draft = { type: 'TASK', custom: {} };
  try {
    for (const { target, column } of chosen) {
      const cell = cells[column]?.trim();
      if (cell) target.read(cell, draft, context);
    }
  } catch (error) {
    return error instanceof Error ? error.message : 'This row could not be read';
  }
  if (!draft.title) return 'There is no title';
  if (draft.startDate && draft.dueDate && draft.dueDate < draft.startDate) {
    return 'The due date is before the start date';
  }
  return draft;
}
