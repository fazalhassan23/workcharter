import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { CreateTypeInput, CustomType } from '@workcharter/shared';
import { takenField } from '../common/errors.js';
import { DatabaseService } from '../database/database.service.js';

@Injectable()
export class ItemTypesService {
  constructor(private readonly database: DatabaseService) {}

  list(): Promise<CustomType[]> {
    return this.database.client.itemType.findMany({ orderBy: { name: 'asc' } });
  }

  async create({ name }: CreateTypeInput): Promise<CustomType> {
    const { itemType } = this.database.client;
    // two names that differ only in capitals would be too easy to confuse
    if (await itemType.findFirst({ where: { name: { equals: name, mode: 'insensitive' } } })) {
      throw takenField('name', 'There is a type with this name already');
    }
    return itemType.create({ data: { name } });
  }

  async remove(id: string): Promise<void> {
    const { itemType, item } = this.database.client;
    const type = await itemType.findUnique({ where: { id } });
    if (!type) throw new NotFoundException();

    // deleted items count, because they can be restored
    const used = await item.count({ where: { type: type.name } });
    if (used > 0) {
      throw new ConflictException(
        `${used} ${used === 1 ? 'item is' : 'items are'} of this type. Change them first.`,
      );
    }
    await itemType.delete({ where: { id } });
  }
}
