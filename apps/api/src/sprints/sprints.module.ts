import { Module } from '@nestjs/common';
import { ProjectsModule } from '../projects/projects.module.js';
import { SprintsController } from './sprints.controller.js';
import { SprintsService } from './sprints.service.js';

@Module({
  imports: [ProjectsModule],
  controllers: [SprintsController],
  providers: [SprintsService],
})
export class SprintsModule {}
