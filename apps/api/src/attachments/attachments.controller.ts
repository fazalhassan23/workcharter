import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  Res,
  StreamableFile,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { type Attachment, attachmentNameSchema } from '@workcharter/shared';
import type { Request, Response } from 'express';
import { CurrentUser } from '../auth/decorators.js';
import { ZodPipe } from '../common/zod.pipe.js';
import type { User } from '../generated/prisma/client.js';
import { AttachmentsService } from './attachments.service.js';

@Controller('items/:itemKey/attachments')
export class AttachmentsController {
  constructor(private readonly attachments: AttachmentsService) {}

  @Get()
  list(@CurrentUser() user: User, @Param('itemKey') itemKey: string): Promise<Attachment[]> {
    return this.attachments.list(user, itemKey);
  }

  /** The body is the file itself. Another site cannot send this type without permission. */
  @Post()
  add(
    @CurrentUser() user: User,
    @Param('itemKey') itemKey: string,
    @Query('name', new ZodPipe(attachmentNameSchema)) name: string,
    @Req() request: Request,
  ): Promise<Attachment> {
    if (request.headers['content-type'] !== 'application/octet-stream') {
      throw new UnsupportedMediaTypeException('Send the file as application/octet-stream');
    }
    return this.attachments.add(user, itemKey, name, request);
  }

  /** Always a download, so an uploaded page can never run as part of this site. */
  @Get(':id')
  async download(
    @CurrentUser() user: User,
    @Param('itemKey') itemKey: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    const file = await this.attachments.download(user, itemKey, id);
    response.attachment(file.name);
    response.type('application/octet-stream');
    response.setHeader('Content-Length', file.size);
    return new StreamableFile(file.content);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentUser() user: User,
    @Param('itemKey') itemKey: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.attachments.remove(user, itemKey, id);
  }
}
