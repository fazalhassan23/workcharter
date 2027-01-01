import { Module } from '@nestjs/common';
import { ProjectsModule } from '../projects/projects.module.js';
import { AttachmentsController } from './attachments.controller.js';
import { AttachmentsService } from './attachments.service.js';
import { FileStore } from './file-store.js';

@Module({
  imports: [ProjectsModule],
  controllers: [AttachmentsController],
  providers: [AttachmentsService, FileStore],
})
export class AttachmentsModule {}
