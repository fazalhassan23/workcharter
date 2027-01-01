import { Module } from '@nestjs/common';
import { ProjectsModule } from '../projects/projects.module.js';
import { ExportService } from './export.service.js';
import { ImportService } from './import.service.js';
import { TransferController } from './transfer.controller.js';

@Module({
  imports: [ProjectsModule],
  controllers: [TransferController],
  providers: [ExportService, ImportService],
})
export class TransferModule {}
