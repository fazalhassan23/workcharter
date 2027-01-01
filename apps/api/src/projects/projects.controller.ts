import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import {
  type Candidate,
  type CreateProjectInput,
  createProjectSchema,
  type Member,
  type Person,
  type Project,
  type SetMemberInput,
  setMemberSchema,
  type UpdateProjectInput,
  updateProjectSchema,
} from '@workcharter/shared';
import { CurrentUser } from '../auth/decorators.js';
import { ZodPipe } from '../common/zod.pipe.js';
import type { User } from '../generated/prisma/client.js';
import { canEdit } from './permissions.js';
import { ProjectsService } from './projects.service.js';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  list(@CurrentUser() user: User): Promise<Project[]> {
    return this.projects.list(user);
  }

  @Post()
  create(
    @CurrentUser() user: User,
    @Body(new ZodPipe(createProjectSchema)) input: CreateProjectInput,
  ): Promise<Project> {
    if (!canEdit(user)) throw new ForbiddenException('Guests cannot create projects');
    return this.projects.create(user, input);
  }

  @Get(':key')
  get(@CurrentUser() user: User, @Param('key') key: string): Promise<Project> {
    return this.projects.get(user, key);
  }

  @Patch(':key')
  update(
    @CurrentUser() user: User,
    @Param('key') key: string,
    @Body(new ZodPipe(updateProjectSchema)) changes: UpdateProjectInput,
  ): Promise<Project> {
    return this.projects.update(user, key, changes);
  }

  @Get(':key/members')
  members(@CurrentUser() user: User, @Param('key') key: string): Promise<Member[]> {
    return this.projects.members(user, key);
  }

  @Get(':key/candidates')
  candidates(@CurrentUser() user: User, @Param('key') key: string): Promise<Candidate[]> {
    return this.projects.candidates(user, key);
  }

  @Get(':key/assignees')
  assignees(@CurrentUser() user: User, @Param('key') key: string): Promise<Person[]> {
    return this.projects.assignees(user, key);
  }

  @Put(':key/members/:userId')
  @HttpCode(204)
  setMember(
    @CurrentUser() user: User,
    @Param('key') key: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body(new ZodPipe(setMemberSchema)) input: SetMemberInput,
  ): Promise<void> {
    return this.projects.setMember(user, key, userId, input);
  }

  @Delete(':key/members/:userId')
  @HttpCode(204)
  removeMember(
    @CurrentUser() user: User,
    @Param('key') key: string,
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<void> {
    return this.projects.removeMember(user, key, userId);
  }
}
