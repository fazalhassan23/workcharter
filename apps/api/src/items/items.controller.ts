import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import {
  type CreateItemInput,
  createItemSchema,
  type DeletedItem,
  type Item,
  type HistoryPage,
  type ItemPage,
  type ItemRef,
  type MoveItemInput,
  moveItemSchema,
  updateItemSchema,
} from '@workcharter/shared';
import { z } from 'zod';
import { CurrentUser } from '../auth/decorators.js';
import { ZodPipe } from '../common/zod.pipe.js';
import type { User } from '../generated/prisma/client.js';
import { ItemsService } from './items.service.js';
import { ItemUpdateService } from './update.service.js';

@Controller()
export class ItemsController {
  constructor(
    private readonly items: ItemsService,
    private readonly updates: ItemUpdateService,
  ) {}

  @Get('projects/:key/items')
  list(
    @CurrentUser() user: User,
    @Param('key') key: string,
    @Query('after', new ZodPipe(z.string().optional())) after?: string,
  ): Promise<ItemPage> {
    return this.items.list(user, key, after);
  }

  @Post('projects/:key/items')
  create(
    @CurrentUser() user: User,
    @Param('key') key: string,
    @Body(new ZodPipe(createItemSchema)) input: CreateItemInput,
  ): Promise<Item> {
    return this.items.create(user, key, input);
  }

  @Get('projects/:key/epics')
  epics(@CurrentUser() user: User, @Param('key') key: string): Promise<ItemRef[]> {
    return this.items.epics(user, key);
  }

  @Get('projects/:key/deleted-items')
  deleted(@CurrentUser() user: User, @Param('key') key: string): Promise<DeletedItem[]> {
    return this.items.deleted(user, key);
  }

  @Get('items/:itemKey')
  get(@CurrentUser() user: User, @Param('itemKey') itemKey: string): Promise<Item> {
    return this.items.get(user, itemKey);
  }

  @Patch('items/:itemKey')
  async update(
    @CurrentUser() user: User,
    @Param('itemKey') itemKey: string,
    @Body(new ZodPipe(updateItemSchema)) changes: z.output<typeof updateItemSchema>,
  ): Promise<Item> {
    await this.updates.update(user, itemKey, changes);
    return this.items.get(user, itemKey);
  }

  /** A drag on the board: maybe a new status, and a new place in the order. */
  @Post('items/:itemKey/move')
  @HttpCode(204)
  async move(
    @CurrentUser() user: User,
    @Param('itemKey') itemKey: string,
    @Body(new ZodPipe(moveItemSchema)) { statusId, afterKey }: MoveItemInput,
  ): Promise<void> {
    // the status first, so that a move the workflow refuses changes nothing
    if (statusId) await this.updates.update(user, itemKey, { statusId });
    await this.items.reorder(user, itemKey, afterKey);
  }

  @Delete('items/:itemKey')
  @HttpCode(204)
  remove(@CurrentUser() user: User, @Param('itemKey') itemKey: string): Promise<void> {
    return this.items.remove(user, itemKey);
  }

  @Post('items/:itemKey/restore')
  @HttpCode(200)
  restore(@CurrentUser() user: User, @Param('itemKey') itemKey: string): Promise<Item> {
    return this.items.restore(user, itemKey);
  }

  @Get('items/:itemKey/history')
  history(
    @CurrentUser() user: User,
    @Param('itemKey') itemKey: string,
    @Query(
      'before',
      new ZodPipe(
        z
          .string()
          .regex(/^\d{1,18}$/)
          .optional(),
      ),
    )
    before?: string,
  ): Promise<HistoryPage> {
    return this.items.history(user, itemKey, before);
  }
}
