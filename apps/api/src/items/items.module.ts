import { Module } from '@nestjs/common';
import { ProjectsModule } from '../projects/projects.module.js';
import { ItemsController } from './items.controller.js';
import { ItemsService } from './items.service.js';
import { SharedPages } from './shared-pages.js';
import { ItemUpdateService } from './update.service.js';

@Module({
  imports: [ProjectsModule],
  controllers: [ItemsController],
  providers: [ItemsService, ItemUpdateService, SharedPages],
  exports: [SharedPages],
})
export class ItemsModule {}
