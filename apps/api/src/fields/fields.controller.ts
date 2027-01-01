import {
  Body,
  Controller,
  Delete,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  createFieldSchema,
  type Field,
  type UpdateFieldInput,
  updateFieldSchema,
} from '@workcharter/shared';
import type { z } from 'zod';
import { CurrentUser } from '../auth/decorators.js';
import { ZodPipe } from '../common/zod.pipe.js';
import type { User } from '../generated/prisma/client.js';
import { FieldsService } from './fields.service.js';

@Controller('projects/:key/fields')
export class FieldsController {
  constructor(private readonly fields: FieldsService) {}

  @Post()
  create(
    @CurrentUser() user: User,
    @Param('key') key: string,
    @Body(new ZodPipe(createFieldSchema)) input: z.output<typeof createFieldSchema>,
  ): Promise<Field> {
    return this.fields.create(user, key, input);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: User,
    @Param('key') key: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(updateFieldSchema)) changes: UpdateFieldInput,
  ): Promise<Field> {
    return this.fields.update(user, key, id, changes);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentUser() user: User,
    @Param('key') key: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.fields.remove(user, key, id);
  }
}
