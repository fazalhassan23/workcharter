import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  Candidate,
  CreateProjectInput,
  Member,
  Person,
  Project,
  SetMemberInput,
  UpdateProjectInput,
} from '@workcharter/shared';
import { invalidField, isPrismaError, takenField } from '../common/errors.js';
import { DatabaseService } from '../database/database.service.js';
import type { User } from '../generated/prisma/client.js';
import { toField } from '../fields/to-field.js';
import { type Access, ProjectAccess } from './access.service.js';
import { assignableIn, canEdit } from './permissions.js';
import { TEMPLATE_STATUSES } from './templates.js';

const person = { id: true, name: true } as const;

@Injectable()
export class ProjectsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly access: ProjectAccess,
  ) {}

  async list(user: User): Promise<Project[]> {
    const projects = await this.access.findAll(user);
    return projects.map(toProject);
  }

  async get(user: User, key: string): Promise<Project> {
    return toProject(await this.access.find(user, key));
  }

  async create(user: User, input: CreateProjectInput): Promise<Project> {
    const { template, ...details } = input;
    try {
      await this.database.client.project.create({
        data: {
          ...details,
          template,
          members: { create: { userId: user.id, role: 'LEAD' } },
          statuses: {
            create: TEMPLATE_STATUSES[template].map((status, position) => ({
              ...status,
              position,
            })),
          },
        },
      });
    } catch (error) {
      if (isPrismaError(error, 'P2002')) throw takenField('key', 'Another project uses this key');
      if (isPrismaError(error, 'P2003')) throw invalidField('spaceId', 'Choose a space');
      throw error;
    }
    return this.get(user, input.key);
  }

  async update(user: User, key: string, changes: UpdateProjectInput): Promise<Project> {
    const { project } = await this.access.findForManaging(user, key);
    await this.database.client.project.update({ where: { id: project.id }, data: changes });
    return this.get(user, project.key);
  }

  async members(user: User, key: string): Promise<Member[]> {
    const { project } = await this.access.find(user, key);
    const members = await this.database.client.projectMember.findMany({
      where: { projectId: project.id },
      include: { user: true },
      orderBy: { user: { name: 'asc' } },
    });
    return members.map((member) => ({
      id: member.user.id,
      name: member.user.name,
      role: member.user.role,
      projectRole: member.role,
    }));
  }

  /** Accounts a lead can add to the project. */
  async candidates(user: User, key: string): Promise<Candidate[]> {
    await this.access.findForManaging(user, key);
    return this.database.client.user.findMany({
      where: { active: true },
      select: { ...person, role: true },
      orderBy: { name: 'asc' },
    });
  }

  async assignees(user: User, key: string): Promise<Person[]> {
    const { project } = await this.access.find(user, key);
    if (!canEdit(user)) return [];
    return this.database.client.user.findMany({
      where: assignableIn(project),
      select: person,
      orderBy: { name: 'asc' },
    });
  }

  async setMember(user: User, key: string, userId: string, input: SetMemberInput): Promise<void> {
    const { project } = await this.access.findForManaging(user, key);
    const account = await this.database.client.user.findFirst({
      where: { id: userId, active: true },
    });
    if (!account) throw new NotFoundException();
    if (account.role === 'GUEST' && input.role === 'LEAD') {
      throw invalidField('role', 'A guest cannot lead a project');
    }

    await this.database.client.projectMember.upsert({
      where: { projectId_userId: { projectId: project.id, userId } },
      create: { projectId: project.id, userId, role: input.role },
      update: { role: input.role },
    });
  }

  async removeMember(user: User, key: string, userId: string): Promise<void> {
    const { project } = await this.access.findForManaging(user, key);
    await this.database.client.projectMember.deleteMany({
      where: { projectId: project.id, userId },
    });
  }
}

function toProject(access: Access): Project {
  const { project } = access;
  const { key, name, visibility, template, space, statuses, fields } = project;
  return {
    key,
    name,
    visibility,
    template,
    space: { id: space.id, name: space.name },
    statuses: statuses.map((status) => ({
      id: status.id,
      name: status.name,
      category: status.category,
    })),
    fields: fields.map(toField),
    canEdit: access.canEdit,
    canManage: access.canManage,
  };
}
