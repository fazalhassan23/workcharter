import { Module } from '@nestjs/common';
import { ProjectsModule } from '../projects/projects.module.js';
import { FieldsController } from './fields.controller.js';
import { FieldsService } from './fields.service.js';

@Module({
  imports: [ProjectsModule],
  controllers: [FieldsController],
  providers: [FieldsService],
})
export class FieldsModule {}
