import {
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  type CreateUserInput,
  createUserSchema,
  type IssuedPassword,
  type UpdateUserInput,
  updateUserSchema,
  type User,
} from '@workcharter/shared';
import { AdminOnly, CurrentUser } from '../auth/decorators.js';
import { ZodPipe } from '../common/zod.pipe.js';
import type { User as UserRecord } from '../generated/prisma/client.js';
import { UsersService } from './users.service.js';

@AdminOnly()
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  list(): Promise<User[]> {
    return this.users.list();
  }

  @Post()
  create(@Body(new ZodPipe(createUserSchema)) input: CreateUserInput): Promise<IssuedPassword> {
    return this.users.create(input);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(updateUserSchema)) changes: UpdateUserInput,
  ): Promise<User> {
    return this.users.update(id, changes);
  }

  @Post(':id/reset-password')
  @HttpCode(200)
  resetPassword(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: UserRecord,
  ): Promise<IssuedPassword> {
    // resetting your own would sign you out before you could read the new password
    if (id === admin.id) throw new ConflictException('Change your own password instead');
    return this.users.resetPassword(id);
  }
}
