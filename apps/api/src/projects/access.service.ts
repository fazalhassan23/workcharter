import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import type { Prisma, ProjectRole, User } from '../generated/prisma/client.js';
import { canEdit, canManage, visibleTo } from './permissions.js';

@Injectable()
export class ProjectAccess {
  constructor(private readonly database: DatabaseService) {}

  /** Every request about a project starts here. One the user may not see does not exist. */
  async find(user: User, key: string) {
    const project = await this.database.client.project.findFirst({
      where: { AND: [{ key: key.toUpperCase() }, visibleTo(user)] },
      include: projectInclude(user),
    });
    if (!project) throw new NotFoundException();
    return toAccess(user, project);
  }

  async findAll(user: User) {
    const projects = await this.database.client.project.findMany({
      where: visibleTo(user),
      include: projectInclude(user),
      orderBy: { name: 'asc' },
    });
    return projects.map((project) => toAccess(user, project));
  }

  async findForEditing(user: User, key: string) {
    const access = await this.find(user, key);
    if (!access.canEdit) throw new ForbiddenException('Guests cannot make changes');
    return access;
  }

  async findForManaging(user: User, key: string) {
    const access = await this.find(user, key);
    if (!access.canManage) {
      throw new ForbiddenException('Only a project lead or an admin can do this');
    }
    return access;
  }
}

/** A project with what is needed to show it and to decide what the user may do. */
function projectInclude(user: User) {
  return {
    space: true,
    statuses: { orderBy: { position: 'asc' } },
    fields: { orderBy: { position: 'asc' } },
    members: { where: { userId: user.id } },
  } satisfies Prisma.ProjectInclude;
}

function toAccess<T extends { members: { role: ProjectRole }[] }>(user: User, project: T) {
  return {
    project,
    canEdit: canEdit(user),
    canManage: canManage(user, project.members[0]?.role),
  };
}

export type Access = Awaited<ReturnType<ProjectAccess['find']>>;
