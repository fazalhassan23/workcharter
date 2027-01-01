import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Comment, CommentInput } from '@workcharter/shared';
import { DatabaseService } from '../database/database.service.js';
import type { Prisma, User } from '../generated/prisma/client.js';
import { liveItem, parseItemKey } from '../items/lookup.js';
import { ProjectAccess } from '../projects/access.service.js';

const include = { author: { select: { id: true, name: true } } } satisfies Prisma.CommentInclude;

type Row = Prisma.CommentGetPayload<{ include: typeof include }>;

function toComment({ id, author, body, createdAt, editedAt }: Row): Comment {
  return {
    id,
    author,
    body,
    createdAt: createdAt.toISOString(),
    editedAt: editedAt?.toISOString() ?? null,
  };
}

/** Anyone who can see a project can comment in it, guests included. */
@Injectable()
export class CommentsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly access: ProjectAccess,
  ) {}

  async list(user: User, itemKey: string): Promise<Comment[]> {
    const item = await this.item(user, itemKey);
    const comments = await this.database.client.comment.findMany({
      where: { itemId: item.id },
      include,
      orderBy: { createdAt: 'asc' },
    });
    return comments.map(toComment);
  }

  async add(user: User, itemKey: string, { body }: CommentInput): Promise<Comment> {
    const item = await this.item(user, itemKey);
    const comment = await this.database.client.comment.create({
      data: { itemId: item.id, authorId: user.id, body },
      include,
    });
    return toComment(comment);
  }

  async edit(user: User, itemKey: string, id: string, { body }: CommentInput): Promise<Comment> {
    await this.own(user, itemKey, id);
    const comment = await this.database.client.comment.update({
      where: { id },
      data: { body, editedAt: new Date() },
      include,
    });
    return toComment(comment);
  }

  async remove(user: User, itemKey: string, id: string): Promise<void> {
    await this.own(user, itemKey, id);
    await this.database.client.comment.delete({ where: { id } });
  }

  private async item(user: User, itemKey: string) {
    const { projectKey, number } = parseItemKey(itemKey);
    const { project } = await this.access.find(user, projectKey);
    return liveItem(this.database.client, project.id, number);
  }

  private async own(user: User, itemKey: string, id: string): Promise<void> {
    const item = await this.item(user, itemKey);
    const comment = await this.database.client.comment.findFirst({
      where: { id, itemId: item.id },
    });
    if (!comment) throw new NotFoundException();
    if (comment.authorId !== user.id) {
      throw new ForbiddenException('Only the author can change a comment');
    }
  }
}
