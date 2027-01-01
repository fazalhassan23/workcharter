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
import { createTypeSchema, type CreateTypeInput, type CustomType } from '@workcharter/shared';
import { AdminOnly } from '../auth/decorators.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { ItemTypesService } from './item-types.service.js';

@Controller('item-types')
export class ItemTypesController {
  constructor(private readonly types: ItemTypesService) {}

  @Get()
  list(): Promise<CustomType[]> {
    return this.types.list();
  }

  @AdminOnly()
  @Post()
  create(@Body(new ZodPipe(createTypeSchema)) input: CreateTypeInput): Promise<CustomType> {
    return this.types.create(input);
  }

  @AdminOnly()
  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.types.remove(id);
  }
}
