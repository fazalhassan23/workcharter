import { Injectable, NotFoundException } from '@nestjs/common';
import {
  type createFieldSchema,
  type Field,
  hasOptions,
  type UpdateFieldInput,
} from '@workcharter/shared';
import type { z } from 'zod';
import { invalidField, isPrismaError, takenField } from '../common/errors.js';
import { DatabaseService } from '../database/database.service.js';
import type { Prisma, User } from '../generated/prisma/client.js';
import { lockProject } from '../items/lookup.js';
import { ProjectAccess } from '../projects/access.service.js';
import { toField } from './to-field.js';

const MAX_FIELDS = 30;

@Injectable()
export class FieldsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly access: ProjectAccess,
  ) {}

  async create(user: User, key: string, input: z.output<typeof createFieldSchema>): Promise<Field> {
    const { project } = await this.access.findForManaging(user, key);
    if (project.fields.length >= MAX_FIELDS) {
      throw invalidField('name', `A project can have ${MAX_FIELDS} fields`);
    }
    try {
      const field = await this.database.client.field.create({
        data: {
          ...input,
          options: hasOptions(input.type) ? input.options : [],
          projectId: project.id,
          position: (project.fields.at(-1)?.position ?? -1) + 1,
        },
      });
      return toField(field);
    } catch (error) {
      if (isPrismaError(error, 'P2002')) throw takenField('name', 'A field has this name already');
      throw error;
    }
  }

  async update(user: User, key: string, id: string, changes: UpdateFieldInput): Promise<Field> {
    const { project } = await this.access.findForManaging(user, key);
    const field = project.fields.find((each) => each.id === id);
    if (!field) throw new NotFoundException();

    try {
      return await this.database.client.$transaction(async (transaction) => {
        await lockProject(transaction, project.id);
        if (changes.options && hasOptions(field.type)) {
          if (changes.options.length === 0)
            throw invalidField('options', 'Add at least one option');
          await refuseIfUsed(
            transaction,
            project.id,
            id,
            field.options.filter((option) => !changes.options?.includes(option)),
          );
        }
        return toField(
          await transaction.field.update({
            where: { id },
            data: {
              name: changes.name,
              options: hasOptions(field.type) ? changes.options : undefined,
            },
          }),
        );
      });
    } catch (error) {
      if (isPrismaError(error, 'P2002')) throw takenField('name', 'A field has this name already');
      throw error;
    }
  }

  /** Removes the field, its values on every item and any move that required it. */
  async remove(user: User, key: string, id: string): Promise<void> {
    const { project } = await this.access.findForManaging(user, key);
    if (!project.fields.some((field) => field.id === id)) throw new NotFoundException();

    await this.database.client.$transaction(async (transaction) => {
      await lockProject(transaction, project.id);
      await transaction.field.delete({ where: { id } });
      await transaction.$executeRaw`
        UPDATE items SET custom = custom - ${id} WHERE project_id = ${project.id}::uuid`;
      await transaction.$executeRaw`
        UPDATE transitions SET required = array_remove(required, ${id})
        WHERE ${id} = ANY(required)`;
    });
  }
}

/** An option still chosen somewhere is kept, so no item loses its value unnoticed. */
async function refuseIfUsed(
  transaction: Prisma.TransactionClient,
  projectId: string,
  fieldId: string,
  removed: string[],
): Promise<void> {
  for (const option of removed) {
    const used = await transaction.item.count({
      where: {
        projectId,
        OR: [
          { custom: { path: [fieldId], equals: option } },
          { custom: { path: [fieldId], array_contains: [option] } },
        ],
      },
    });
    if (used > 0) throw invalidField('options', `Some items still use "${option}"`);
  }
}
