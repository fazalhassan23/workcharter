import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type {
  BurndownDay,
  CloseSprintInput,
  createSprintSchema,
  Sprint,
  StartSprintInput,
} from '@workcharter/shared';
import type { z } from 'zod';
import { invalidField } from '../common/errors.js';
import { DatabaseService } from '../database/database.service.js';
import type { Prisma, Sprint as SprintRecord, User } from '../generated/prisma/client.js';
import { toDate } from '../items/item-record.js';
import { lockProject } from '../items/lookup.js';
import { ProjectAccess } from '../projects/access.service.js';
import { burndown } from './burndown.js';
import { recordSnapshots } from './snapshots.js';

const VELOCITY_SPRINTS = 6;

@Injectable()
export class SprintsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly access: ProjectAccess,
  ) {}

  async list(user: User, key: string): Promise<Sprint[]> {
    const { project } = await this.access.find(user, key);
    const sprints = await this.database.client.sprint.findMany({
      where: { projectId: project.id },
      orderBy: { createdAt: 'asc' },
    });
    return sprints.map(toSprint);
  }

  /** The last closed sprints, oldest first. */
  async velocity(user: User, key: string): Promise<Sprint[]> {
    const { project } = await this.access.find(user, key);
    const sprints = await this.database.client.sprint.findMany({
      where: { projectId: project.id, state: 'CLOSED' },
      orderBy: { closedAt: 'desc' },
      take: VELOCITY_SPRINTS,
    });
    return sprints.toReversed().map(toSprint);
  }

  async create(
    user: User,
    key: string,
    input: z.output<typeof createSprintSchema>,
  ): Promise<Sprint> {
    const { project } = await this.access.findForEditing(user, key);
    const sprint = await this.database.client.sprint.create({
      data: { ...input, projectId: project.id },
    });
    return toSprint(sprint);
  }

  async start(user: User, key: string, id: string, dates: StartSprintInput): Promise<Sprint> {
    return this.change(user, key, id, 'PLANNED', async (transaction, sprint) => {
      const running = await transaction.sprint.count({
        where: { projectId: sprint.projectId, state: 'ACTIVE' },
      });
      if (running > 0) throw new ConflictException('Close the running sprint first');

      const items = await transaction.item.findMany({
        where: { sprintId: id, deletedAt: null },
        select: { id: true, points: true },
      });
      const started = await transaction.sprint.update({
        where: { id },
        data: {
          state: 'ACTIVE',
          startDate: new Date(dates.startDate),
          endDate: new Date(dates.endDate),
          committedPoints: total(items),
        },
      });
      await recordSnapshots(
        transaction,
        sprint.projectId,
        items.map((item) => item.id),
      );
      return started;
    });
  }

  /** Finished items stay with the sprint. The rest go where the person chooses. */
  async close(
    user: User,
    key: string,
    id: string,
    { moveToSprintId }: CloseSprintInput,
  ): Promise<Sprint> {
    return this.change(user, key, id, 'ACTIVE', async (transaction, sprint) => {
      if (moveToSprintId) {
        const target = await transaction.sprint.findFirst({
          where: { id: moveToSprintId, projectId: sprint.projectId, state: 'PLANNED' },
        });
        if (!target) throw invalidField('moveToSprintId', 'Choose a sprint that has not started');
      }

      const items = await transaction.item.findMany({
        where: { sprintId: id, deletedAt: null },
        select: { id: true, points: true, status: { select: { category: true } } },
      });
      const done = items.filter((item) => item.status.category === 'DONE');
      // deleted items move too, so that restoring one does not put it in a closed sprint
      await transaction.item.updateMany({
        where: { sprintId: id, status: { category: { not: 'DONE' } } },
        data: { sprintId: moveToSprintId },
      });
      return transaction.sprint.update({
        where: { id },
        data: { state: 'CLOSED', closedAt: new Date(), completedPoints: total(done) },
      });
    });
  }

  async remove(user: User, key: string, id: string): Promise<void> {
    await this.change(user, key, id, 'PLANNED', async (transaction) => {
      await transaction.item.updateMany({ where: { sprintId: id }, data: { sprintId: null } });
      return transaction.sprint.delete({ where: { id } });
    });
  }

  async burndown(user: User, key: string, id: string): Promise<BurndownDay[]> {
    const { project } = await this.access.find(user, key);
    const sprint = await this.database.client.sprint.findFirst({
      where: { id, projectId: project.id },
      include: { snapshots: { orderBy: { id: 'asc' } } },
    });
    if (!sprint) throw new NotFoundException();
    const { startDate, closedAt, snapshots } = sprint;
    if (!startDate) return [];

    // up to today while it runs, and past the planned end if it overran
    const until = closedAt ?? new Date();
    return burndown(snapshots, toDate(startDate) ?? '', toDate(until) ?? '');
  }

  private async change(
    user: User,
    key: string,
    id: string,
    state: SprintRecord['state'],
    apply: (transaction: Prisma.TransactionClient, sprint: SprintRecord) => Promise<SprintRecord>,
  ): Promise<Sprint> {
    const { project } = await this.access.findForEditing(user, key);
    return this.database.client.$transaction(async (transaction) => {
      await lockProject(transaction, project.id);
      const sprint = await transaction.sprint.findFirst({ where: { id, projectId: project.id } });
      if (!sprint) throw new NotFoundException();
      if (sprint.state !== state) {
        throw new ConflictException(`This sprint is ${sprint.state.toLowerCase()}`);
      }
      return toSprint(await apply(transaction, sprint));
    });
  }
}

function total(items: { points: number | null }[]): number {
  return items.reduce((sum, item) => sum + (item.points ?? 0), 0);
}

function toSprint(sprint: SprintRecord): Sprint {
  const { id, name, goal, state, committedPoints, completedPoints } = sprint;
  return {
    id,
    name,
    goal,
    state,
    startDate: toDate(sprint.startDate),
    endDate: toDate(sprint.endDate),
    committedPoints,
    completedPoints,
  };
}
