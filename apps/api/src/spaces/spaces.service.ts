import { Injectable } from '@nestjs/common';
import type { CreateSpaceInput, Space } from '@workcharter/shared';
import { isPrismaError, takenField } from '../common/errors.js';
import { DatabaseService } from '../database/database.service.js';
import type { User } from '../generated/prisma/client.js';
import { visibleTo } from '../projects/permissions.js';

@Injectable()
export class SpacesService {
  constructor(private readonly database: DatabaseService) {}

  list(user: User): Promise<Space[]> {
    return this.database.client.space.findMany({
      // a guest learns only of the spaces around their own projects
      where: user.role === 'GUEST' ? { projects: { some: visibleTo(user) } } : {},
      orderBy: { name: 'asc' },
    });
  }

  async create(input: CreateSpaceInput): Promise<Space> {
    try {
      return await this.database.client.space.create({ data: input });
    } catch (error) {
      if (isPrismaError(error, 'P2002')) throw takenField('name', 'A space has this name already');
      throw error;
    }
  }
}
