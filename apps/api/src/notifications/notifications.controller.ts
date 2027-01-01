import { Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import type { Notification, Person, Watch } from '@workcharter/shared';
import { CurrentUser } from '../auth/decorators.js';
import type { User } from '../generated/prisma/client.js';
import { NotificationsService } from './notifications.service.js';

@Controller()
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get('notifications')
  list(@CurrentUser() user: User): Promise<Notification[]> {
    return this.notifications.list(user);
  }

  @Post('notifications/read')
  @HttpCode(204)
  readAll(@CurrentUser() user: User): Promise<void> {
    return this.notifications.read(user);
  }

  @Post('notifications/:id/read')
  @HttpCode(204)
  read(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.notifications.read(user, id);
  }

  @Get('items/:itemKey/watch')
  watching(@CurrentUser() user: User, @Param('itemKey') itemKey: string): Promise<Watch> {
    return this.notifications.watching(user, itemKey);
  }

  @Put('items/:itemKey/watch')
  watch(@CurrentUser() user: User, @Param('itemKey') itemKey: string): Promise<Watch> {
    return this.notifications.setWatching(user, itemKey, true);
  }

  @Delete('items/:itemKey/watch')
  unwatch(@CurrentUser() user: User, @Param('itemKey') itemKey: string): Promise<Watch> {
    return this.notifications.setWatching(user, itemKey, false);
  }

  @Get('items/:itemKey/mentionable')
  mentionable(@CurrentUser() user: User, @Param('itemKey') itemKey: string): Promise<Person[]> {
    return this.notifications.mentionable(user, itemKey);
  }
}
