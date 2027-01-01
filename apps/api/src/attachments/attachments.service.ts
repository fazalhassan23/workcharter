import { randomUUID } from 'node:crypto';
import type { Readable } from 'node:stream';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { Attachment } from '@workcharter/shared';
import { DatabaseService } from '../database/database.service.js';
import type { Prisma, User } from '../generated/prisma/client.js';
import { liveItem, parseItemKey } from '../items/lookup.js';
import { announce } from '../notifications/announce.js';
import { ProjectAccess } from '../projects/access.service.js';
import { FileStore } from './file-store.js';

const include = {
  uploader: { select: { id: true, name: true } },
} satisfies Prisma.AttachmentInclude;

type Row = Prisma.AttachmentGetPayload<{ include: typeof include }>;

function toAttachment({ id, name, size, uploader, createdAt }: Row): Attachment {
  return { id, name, size, uploadedBy: uploader, createdAt: createdAt.toISOString() };
}

@Injectable()
export class AttachmentsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly access: ProjectAccess,
    private readonly files: FileStore,
  ) {}

  async list(user: User, itemKey: string): Promise<Attachment[]> {
    const { item } = await this.item(user, itemKey);
    const attachments = await this.database.client.attachment.findMany({
      where: { itemId: item.id },
      include,
      orderBy: { createdAt: 'asc' },
    });
    return attachments.map(toAttachment);
  }

  async add(user: User, itemKey: string, name: string, source: Readable): Promise<Attachment> {
    const { project, item } = await this.item(user, itemKey, { forEditing: true });
    const id = randomUUID();
    const size = await this.files.save(id, source);
    const attachment = await this.database.client.$transaction(async (transaction) => {
      await transaction.itemEvent.create({
        data: { itemId: item.id, actorId: user.id, field: 'attachment', newValue: name },
      });
      await announce(transaction, {
        project,
        itemId: item.id,
        actorId: user.id,
        watchers: 'CHANGED',
      });
      return transaction.attachment.create({
        data: { id, itemId: item.id, uploaderId: user.id, name, size },
        include,
      });
    });
    return toAttachment(attachment);
  }

  async download(user: User, itemKey: string, id: string) {
    const { item } = await this.item(user, itemKey);
    const { name, size } = await this.find(item.id, id);
    return { name, size, content: this.files.read(id) };
  }

  async remove(user: User, itemKey: string, id: string): Promise<void> {
    const { item } = await this.item(user, itemKey, { forEditing: true });
    const { name } = await this.find(item.id, id);
    await this.database.client.$transaction([
      this.database.client.attachment.delete({ where: { id } }),
      this.database.client.itemEvent.create({
        data: { itemId: item.id, actorId: user.id, field: 'attachment', oldValue: name },
      }),
    ]);
    await this.files.remove(id);
  }

  private async item(user: User, itemKey: string, { forEditing = false } = {}) {
    const { projectKey, number } = parseItemKey(itemKey);
    const { project } = forEditing
      ? await this.access.findForEditing(user, projectKey)
      : await this.access.find(user, projectKey);
    return { project, item: await liveItem(this.database.client, project.id, number) };
  }

  private async find(itemId: string, id: string) {
    const attachment = await this.database.client.attachment.findFirst({ where: { id, itemId } });
    if (!attachment) throw new NotFoundException();
    return attachment;
  }
}
