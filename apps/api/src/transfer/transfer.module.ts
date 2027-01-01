import { Module } from '@nestjs/common';
import { ProjectsModule } from '../projects/projects.module.js';
import { ExportService } from './export.service.js';
import { ImportService } from './import.service.js';
import { OrganisationExportController } from './organisation-export.controller.js';
import { OrganisationExportService } from './organisation-export.service.js';
import { TransferController } from './transfer.controller.js';

@Module({
  imports: [ProjectsModule],
  controllers: [TransferController, OrganisationExportController],
  providers: [ExportService, ImportService, OrganisationExportService],
})
export class TransferModule {}
