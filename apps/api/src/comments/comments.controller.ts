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
} from '@nestjs/common';
import { type Comment, type CommentInput, commentInputSchema } from '@workcharter/shared';
import { CurrentUser } from '../auth/decorators.js';
import { ZodPipe } from '../common/zod.pipe.js';
import type { User } from '../generated/prisma/client.js';
import { CommentsService } from './comments.service.js';

@Controller('items/:itemKey/comments')
export class CommentsController {
  constructor(private readonly comments: CommentsService) {}

  @Get()
  list(@CurrentUser() user: User, @Param('itemKey') itemKey: string): Promise<Comment[]> {
    return this.comments.list(user, itemKey);
  }

  @Post()
  add(
    @CurrentUser() user: User,
    @Param('itemKey') itemKey: string,
    @Body(new ZodPipe(commentInputSchema)) input: CommentInput,
  ): Promise<Comment> {
    return this.comments.add(user, itemKey, input);
  }

  @Patch(':id')
  edit(
    @CurrentUser() user: User,
    @Param('itemKey') itemKey: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(commentInputSchema)) input: CommentInput,
  ): Promise<Comment> {
    return this.comments.edit(user, itemKey, id, input);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentUser() user: User,
    @Param('itemKey') itemKey: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.comments.remove(user, itemKey, id);
  }
}
