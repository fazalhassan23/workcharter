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
import { type CreateViewInput, createViewSchema, type SavedView } from '@workcharter/shared';
import { CurrentUser } from '../auth/decorators.js';
import { ZodPipe } from '../common/zod.pipe.js';
import type { User } from '../generated/prisma/client.js';
import { ViewsService } from './views.service.js';

@Controller('projects/:key/views')
export class ViewsController {
  constructor(private readonly views: ViewsService) {}

  @Get()
  list(@CurrentUser() user: User, @Param('key') key: string): Promise<SavedView[]> {
    return this.views.list(user, key);
  }

  @Post()
  create(
    @CurrentUser() user: User,
    @Param('key') key: string,
    @Body(new ZodPipe(createViewSchema)) input: CreateViewInput,
  ): Promise<SavedView> {
    return this.views.create(user, key, input);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentUser() user: User,
    @Param('key') key: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.views.remove(user, key, id);
  }
}
