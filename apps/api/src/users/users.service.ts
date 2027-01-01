import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { CreateUserInput, IssuedPassword, UpdateUserInput, User } from '@workcharter/shared';
import { hashPassword, temporaryPassword } from '../auth/password.js';
import { SessionService } from '../auth/session.service.js';
import { DatabaseService } from '../database/database.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { toUser } from './to-user.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly database: DatabaseService,
    private readonly sessions: SessionService,
  ) {}

  async list(): Promise<User[]> {
    const users = await this.database.client.user.findMany({ orderBy: { name: 'asc' } });
    return users.map(toUser);
  }

  async create(input: CreateUserInput): Promise<IssuedPassword> {
    const password = temporaryPassword();
    try {
      const user = await this.database.client.user.create({
        data: { ...input, passwordHash: await hashPassword(password), mustChangePassword: true },
      });
      return { user: toUser(user), temporaryPassword: password };
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException({
          message: 'An account with this email address already exists',
          fields: { email: 'An account with this email address already exists' },
        });
      }
      throw error;
    }
  }

  async update(id: string, changes: UpdateUserInput): Promise<User> {
    const user = await this.database.client.$transaction(async (transaction) => {
      // locked so that two admins cannot demote each other at the same moment
      const admins = await transaction.$queryRaw<{ id: string }[]>`
        SELECT id FROM users WHERE role = 'ADMIN' AND active ORDER BY id FOR UPDATE`;

      const removesAdmin =
        changes.active === false || (changes.role !== undefined && changes.role !== 'ADMIN');
      if (removesAdmin && admins.length === 1 && admins[0]?.id === id) {
        throw new ConflictException('WorkCharter needs at least one active admin');
      }

      const existing = await transaction.user.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException();
      return transaction.user.update({ where: { id }, data: changes });
    });

    if (!user.active) await this.sessions.endAll(id);
    return toUser(user);
  }

  async resetPassword(id: string): Promise<IssuedPassword> {
    const password = temporaryPassword();
    try {
      const user = await this.database.client.user.update({
        where: { id },
        data: { passwordHash: await hashPassword(password), mustChangePassword: true },
      });
      await this.sessions.endAll(id);
      return { user: toUser(user), temporaryPassword: password };
    } catch (error) {
      if (isPrismaError(error, 'P2025')) throw new NotFoundException();
      throw error;
    }
  }
}

function isPrismaError(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}
