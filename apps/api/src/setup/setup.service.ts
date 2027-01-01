import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import type { SetupInput, SetupStatus } from '@workcharter/shared';
import { hashPassword } from '../auth/password.js';
import { DatabaseService } from '../database/database.service.js';
import { Prisma, type User } from '../generated/prisma/client.js';

@Injectable()
export class SetupService implements OnApplicationBootstrap {
  private readonly logger = new Logger('Setup');
  /** Proves that whoever runs setup can read the server log. New on every start. */
  private readonly code = randomBytes(6).toString('hex').toUpperCase();

  constructor(private readonly database: DatabaseService) {}

  async onApplicationBootstrap(): Promise<void> {
    const { required } = await this.status();
    if (required) {
      this.logger.log(`WorkCharter is not set up yet. Setup code: ${this.code}`);
    }
  }

  async status(): Promise<SetupStatus> {
    const settings = await this.database.client.settings.findUnique({ where: { id: 1 } });
    return { required: !settings, organisationName: settings?.organisationName ?? null };
  }

  async createFirstAdmin(input: SetupInput): Promise<User> {
    if (!(await this.status()).required) throw alreadySetUp();
    if (!matches(input.code.toUpperCase(), this.code)) {
      throw new ForbiddenException({
        code: 'invalid_input',
        message: 'The setup code is not correct',
        fields: { code: 'The setup code is not correct' },
      });
    }

    const passwordHash = await hashPassword(input.password);
    try {
      return await this.database.client.$transaction(async (transaction) => {
        // the fixed id makes a second, simultaneous setup fail
        await transaction.settings.create({
          data: { id: 1, organisationName: input.organisationName },
        });
        return transaction.user.create({
          data: { name: input.name, email: input.email, role: 'ADMIN', passwordHash },
        });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw alreadySetUp();
      }
      throw error;
    }
  }
}

const alreadySetUp = () => new ConflictException('WorkCharter is already set up');

const digest = (value: string) => createHash('sha256').update(value).digest();

function matches(given: string, expected: string): boolean {
  return timingSafeEqual(digest(given), digest(expected));
}
