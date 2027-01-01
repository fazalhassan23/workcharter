import { Injectable, NotFoundException } from '@nestjs/common';
import {
  type CreateStatusInput,
  REQUIRABLE,
  type Status,
  type UpdateStatusInput,
  type Workflow,
} from '@workcharter/shared';
import { invalidField, isPrismaError, takenField } from '../common/errors.js';
import { DatabaseService } from '../database/database.service.js';
import type { Prisma, Status as StatusRecord, User } from '../generated/prisma/client.js';
import { lockProject } from '../items/lookup.js';
import { recordSnapshots } from '../sprints/snapshots.js';
import { ProjectAccess } from '../projects/access.service.js';

const MAX_STATUSES = 20;

@Injectable()
export class WorkflowsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly access: ProjectAccess,
  ) {}

  async get(user: User, key: string): Promise<Workflow> {
    const { project } = await this.access.find(user, key);
    const transitions = await this.database.client.transition.findMany({
      where: { from: { projectId: project.id } },
      select: { fromId: true, toId: true, required: true },
    });
    return { restrictMoves: project.restrictMoves, transitions };
  }

  /** Replaces all the rules at once, which is how they are edited. */
  async replace(user: User, key: string, workflow: Workflow): Promise<Workflow> {
    const { project } = await this.access.findForManaging(user, key);
    const statuses = new Set(project.statuses.map((status) => status.id));
    const requirable = new Set([
      ...Object.keys(REQUIRABLE),
      ...project.fields.map((field) => field.id),
    ]);
    const moves = new Set<string>();
    for (const { fromId, toId, required } of workflow.transitions) {
      if (!statuses.has(fromId) || !statuses.has(toId) || fromId === toId) {
        throw invalidField('transitions', 'A move needs two different statuses of this project');
      }
      if (required.some((need) => !requirable.has(need))) {
        throw invalidField('transitions', 'A move requires something this project does not have');
      }
      moves.add(`${fromId} ${toId}`);
    }
    if (moves.size !== workflow.transitions.length) {
      throw invalidField('transitions', 'Each move can be listed once');
    }

    await this.database.client.$transaction(async (transaction) => {
      await lockProject(transaction, project.id);
      await transaction.project.update({
        where: { id: project.id },
        data: { restrictMoves: workflow.restrictMoves },
      });
      await transaction.transition.deleteMany({ where: { from: { projectId: project.id } } });
      await transaction.transition.createMany({ data: workflow.transitions });
    });
    return this.get(user, key);
  }

  async createStatus(user: User, key: string, input: CreateStatusInput): Promise<Status> {
    const { project } = await this.access.findForManaging(user, key);
    if (project.statuses.length >= MAX_STATUSES) {
      throw invalidField('name', `A project can have ${MAX_STATUSES} statuses`);
    }
    try {
      const status = await this.database.client.status.create({
        data: {
          ...input,
          projectId: project.id,
          position: (project.statuses.at(-1)?.position ?? -1) + 1,
        },
      });
      return toStatus(status);
    } catch (error) {
      if (isPrismaError(error, 'P2002')) throw takenStatusName();
      throw error;
    }
  }

  async updateStatus(
    user: User,
    key: string,
    id: string,
    { position, ...changes }: UpdateStatusInput,
  ): Promise<Status> {
    const { project } = await this.access.findForManaging(user, key);
    const status = project.statuses.find((each) => each.id === id);
    if (!status) throw new NotFoundException();

    try {
      return await this.database.client.$transaction(async (transaction) => {
        await lockProject(transaction, project.id);
        if (position !== undefined) {
          const order = project.statuses.filter((each) => each.id !== id);
          order.splice(position, 0, status);
          for (const [index, each] of order.entries()) {
            await transaction.status.update({ where: { id: each.id }, data: { position: index } });
          }
        }
        const updated = await transaction.status.update({ where: { id }, data: changes });
        const items = await transaction.item.findMany({
          where: { statusId: id },
          select: { id: true },
        });
        await recordSnapshots(
          transaction,
          project.id,
          items.map((item) => item.id),
        );
        return toStatus(updated);
      });
    } catch (error) {
      if (isPrismaError(error, 'P2002')) throw takenStatusName();
      throw error;
    }
  }

  /** A status with items in it can only go once they have somewhere else to be. */
  async removeStatus(user: User, key: string, id: string, replacementId?: string): Promise<void> {
    const { project } = await this.access.findForManaging(user, key);
    const status = project.statuses.find((each) => each.id === id);
    if (!status) throw new NotFoundException();
    if (project.statuses.length === 1) {
      throw invalidField('replacementId', 'A project needs at least one status');
    }
    const replacement = project.statuses.find(
      (each) => each.id === replacementId && each.id !== id,
    );

    await this.database.client.$transaction(async (transaction) => {
      await lockProject(transaction, project.id);
      const moved = await moveItems(transaction, user, status, replacement);
      await transaction.status.delete({ where: { id } });
      await recordSnapshots(transaction, project.id, moved);
    });
  }
}

/** Deleted items count too, as they can still be restored. Workflow rules do not apply. */
async function moveItems(
  transaction: Prisma.TransactionClient,
  user: User,
  from: StatusRecord,
  to: StatusRecord | undefined,
): Promise<string[]> {
  const items = await transaction.item.findMany({
    where: { statusId: from.id },
    select: { id: true },
  });
  if (items.length === 0) return [];
  if (!to) throw invalidField('replacementId', `Choose where the items in ${from.name} should go`);

  await transaction.item.updateMany({ where: { statusId: from.id }, data: { statusId: to.id } });
  await transaction.itemEvent.createMany({
    data: items.map((item) => ({
      itemId: item.id,
      actorId: user.id,
      field: 'status',
      oldValue: from.name,
      newValue: to.name,
    })),
  });
  return items.map((item) => item.id);
}

function toStatus({ id, name, category }: StatusRecord): Status {
  return { id, name, category };
}

function takenStatusName() {
  return takenField('name', 'A status has this name already');
}
