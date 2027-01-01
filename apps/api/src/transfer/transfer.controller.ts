import { Body, Controller, Get, Header, HttpCode, Param, Post, Res } from '@nestjs/common';
import { type ImportResult, importInputSchema } from '@workcharter/shared';
import type { Response } from 'express';
import type { z } from 'zod';
import { CurrentUser } from '../auth/decorators.js';
import { ZodPipe } from '../common/zod.pipe.js';
import type { User } from '../generated/prisma/client.js';
import { ExportService } from './export.service.js';
import { ImportService } from './import.service.js';

@Controller('projects/:key')
export class TransferController {
  constructor(
    private readonly exports: ExportService,
    private readonly imports: ImportService,
  ) {}

  @Get('export.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async export(
    @CurrentUser() user: User,
    @Param('key') key: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<string> {
    const csv = await this.exports.csv(user, key);
    // the key is only letters once the project has been found
    response.setHeader('Content-Disposition', `attachment; filename=${key.toUpperCase()}.csv`);
    return csv;
  }

  @Post('import')
  @HttpCode(200)
  import(
    @CurrentUser() user: User,
    @Param('key') key: string,
    @Body(new ZodPipe(importInputSchema)) input: z.output<typeof importInputSchema>,
  ): Promise<ImportResult> {
    return this.imports.import(user, key, input);
  }
}
