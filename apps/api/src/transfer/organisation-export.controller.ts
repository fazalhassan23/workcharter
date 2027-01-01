import { Readable } from 'node:stream';
import { Controller, Get, Header, StreamableFile } from '@nestjs/common';
import { AdminOnly } from '../auth/decorators.js';
import { OrganisationExportService } from './organisation-export.service.js';

@AdminOnly()
@Controller('export')
export class OrganisationExportController {
  constructor(private readonly exports: OrganisationExportService) {}

  @Get()
  @Header('Content-Disposition', 'attachment; filename=workcharter.json')
  download(): StreamableFile {
    return new StreamableFile(Readable.from(this.exports.json()), {
      type: 'application/json; charset=utf-8',
    });
  }
}
