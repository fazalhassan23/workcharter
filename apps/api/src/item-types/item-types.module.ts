import { Module } from '@nestjs/common';
import { ItemTypesController } from './item-types.controller.js';
import { ItemTypesService } from './item-types.service.js';

@Module({
  controllers: [ItemTypesController],
  providers: [ItemTypesService],
})
export class ItemTypesModule {}
