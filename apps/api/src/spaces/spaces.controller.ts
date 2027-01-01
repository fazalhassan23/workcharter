import { Body, Controller, ForbiddenException, Get, Post } from '@nestjs/common';
import { type CreateSpaceInput, createSpaceSchema, type Space } from '@workcharter/shared';
import { CurrentUser } from '../auth/decorators.js';
import { ZodPipe } from '../common/zod.pipe.js';
import type { User } from '../generated/prisma/client.js';
import { canEdit } from '../projects/permissions.js';
import { SpacesService } from './spaces.service.js';

@Controller('spaces')
export class SpacesController {
  constructor(private readonly spaces: SpacesService) {}

  @Get()
  list(@CurrentUser() user: User): Promise<Space[]> {
    return this.spaces.list(user);
  }

  @Post()
  create(
    @CurrentUser() user: User,
    @Body(new ZodPipe(createSpaceSchema)) input: CreateSpaceInput,
  ): Promise<Space> {
    if (!canEdit(user)) throw new ForbiddenException('Guests cannot create spaces');
    return this.spaces.create(input);
  }
}
