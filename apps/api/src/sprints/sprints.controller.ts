import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  type BurndownDay,
  type CloseSprintInput,
  closeSprintSchema,
  createSprintSchema,
  type Sprint,
  type StartSprintInput,
  startSprintSchema,
} from '@workcharter/shared';
import type { z } from 'zod';
import { CurrentUser } from '../auth/decorators.js';
import { ZodPipe } from '../common/zod.pipe.js';
import type { User } from '../generated/prisma/client.js';
import { SprintsService } from './sprints.service.js';

@Controller('projects/:key')
export class SprintsController {
  constructor(private readonly sprints: SprintsService) {}

  @Get('sprints')
  list(@CurrentUser() user: User, @Param('key') key: string): Promise<Sprint[]> {
    return this.sprints.list(user, key);
  }

  @Get('velocity')
  velocity(@CurrentUser() user: User, @Param('key') key: string): Promise<Sprint[]> {
    return this.sprints.velocity(user, key);
  }

  @Post('sprints')
  create(
    @CurrentUser() user: User,
    @Param('key') key: string,
    @Body(new ZodPipe(createSprintSchema)) input: z.output<typeof createSprintSchema>,
  ): Promise<Sprint> {
    return this.sprints.create(user, key, input);
  }

  @Post('sprints/:id/start')
  @HttpCode(200)
  start(
    @CurrentUser() user: User,
    @Param('key') key: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(startSprintSchema)) dates: StartSprintInput,
  ): Promise<Sprint> {
    return this.sprints.start(user, key, id, dates);
  }

  @Post('sprints/:id/close')
  @HttpCode(200)
  close(
    @CurrentUser() user: User,
    @Param('key') key: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(closeSprintSchema)) input: CloseSprintInput,
  ): Promise<Sprint> {
    return this.sprints.close(user, key, id, input);
  }

  @Delete('sprints/:id')
  @HttpCode(204)
  remove(
    @CurrentUser() user: User,
    @Param('key') key: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.sprints.remove(user, key, id);
  }

  @Get('sprints/:id/burndown')
  burndown(
    @CurrentUser() user: User,
    @Param('key') key: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<BurndownDay[]> {
    return this.sprints.burndown(user, key, id);
  }
}
