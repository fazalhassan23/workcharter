import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { CreateViewInput, SavedView } from '@workcharter/shared';
import { DatabaseService } from '../database/database.service.js';
import type { SavedView as ViewRecord, User } from '../generated/prisma/client.js';
import { type Access, ProjectAccess } from '../projects/access.service.js';

@Injectable()
export class ViewsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly access: ProjectAccess,
  ) {}

  /** The user's own views and the ones shared with the project. */
  async list(user: User, key: string): Promise<SavedView[]> {
    const access = await this.access.find(user, key);
    const views = await this.database.client.savedView.findMany({
      where: { projectId: access.project.id, OR: [{ ownerId: user.id }, { shared: true }] },
      orderBy: { name: 'asc' },
    });
    return views.map((view) => toView(view, user, access));
  }

  async create(user: User, key: string, input: CreateViewInput): Promise<SavedView> {
    const access = await this.access.findForEditing(user, key);
    const view = await this.database.client.savedView.create({
      data: { ...input, projectId: access.project.id, ownerId: user.id },
    });
    return toView(view, user, access);
  }

  async remove(user: User, key: string, id: string): Promise<void> {
    const access = await this.access.find(user, key);
    const view = await this.database.client.savedView.findFirst({
      where: { id, projectId: access.project.id, OR: [{ ownerId: user.id }, { shared: true }] },
    });
    if (!view) throw new NotFoundException();
    if (!toView(view, user, access).canDelete) {
      throw new ForbiddenException('Only its owner or a project lead can delete this view');
    }
    await this.database.client.savedView.delete({ where: { id } });
  }
}

function toView({ id, name, query, shared, ownerId }: ViewRecord, user: User, access: Access) {
  const canDelete = ownerId === user.id || (shared && access.canManage);
  return { id, name, query, shared, canDelete };
}
