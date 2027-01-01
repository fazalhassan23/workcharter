import { Module } from '@nestjs/common';
import { ProjectAccess } from './access.service.js';
import { ProjectsController } from './projects.controller.js';
import { ProjectsService } from './projects.service.js';

@Module({
  controllers: [ProjectsController],
  providers: [ProjectAccess, ProjectsService],
  exports: [ProjectAccess],
})
export class ProjectsModule {}
