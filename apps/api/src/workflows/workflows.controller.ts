import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  type CreateStatusInput,
  createStatusSchema,
  type DeleteStatusQuery,
  deleteStatusSchema,
  type Status,
  type UpdateStatusInput,
  updateStatusSchema,
  type Workflow,
  workflowSchema,
} from '@workcharter/shared';
import { CurrentUser } from '../auth/decorators.js';
import { ZodPipe } from '../common/zod.pipe.js';
import type { User } from '../generated/prisma/client.js';
import { WorkflowsService } from './workflows.service.js';

@Controller('projects/:key')
export class WorkflowsController {
  constructor(private readonly workflows: WorkflowsService) {}

  @Get('workflow')
  get(@CurrentUser() user: User, @Param('key') key: string): Promise<Workflow> {
    return this.workflows.get(user, key);
  }

  @Put('workflow')
  replace(
    @CurrentUser() user: User,
    @Param('key') key: string,
    @Body(new ZodPipe(workflowSchema)) workflow: Workflow,
  ): Promise<Workflow> {
    return this.workflows.replace(user, key, workflow);
  }

  @Post('statuses')
  createStatus(
    @CurrentUser() user: User,
    @Param('key') key: string,
    @Body(new ZodPipe(createStatusSchema)) input: CreateStatusInput,
  ): Promise<Status> {
    return this.workflows.createStatus(user, key, input);
  }

  @Patch('statuses/:id')
  updateStatus(
    @CurrentUser() user: User,
    @Param('key') key: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(updateStatusSchema)) changes: UpdateStatusInput,
  ): Promise<Status> {
    return this.workflows.updateStatus(user, key, id, changes);
  }

  @Delete('statuses/:id')
  @HttpCode(204)
  removeStatus(
    @CurrentUser() user: User,
    @Param('key') key: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Query(new ZodPipe(deleteStatusSchema)) { replacementId }: DeleteStatusQuery,
  ): Promise<void> {
    return this.workflows.removeStatus(user, key, id, replacementId);
  }
}
