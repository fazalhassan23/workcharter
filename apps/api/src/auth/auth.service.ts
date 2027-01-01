import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import type { ChangePasswordInput, SignInInput } from '@workcharter/shared';
import { DatabaseService } from '../database/database.service.js';
import type { User } from '../generated/prisma/client.js';
import { hashPassword, verifyPassword } from './password.js';

@Injectable()
export class AuthService {
  constructor(private readonly database: DatabaseService) {}

  async checkCredentials({ email, password }: SignInInput): Promise<User> {
    const user = await this.database.client.user.findUnique({ where: { email } });
    const matches = await verifyPassword(password, user?.passwordHash);

    // one message for every failure, so that accounts cannot be discovered
    if (!user || !matches || !user.active) {
      throw new UnauthorizedException('The email address or password is not correct');
    }
    return user;
  }

  async changePassword(user: User, input: ChangePasswordInput): Promise<User> {
    if (!(await verifyPassword(input.currentPassword, user.passwordHash))) {
      throw new BadRequestException({
        code: 'invalid_input',
        message: 'Your current password is not correct',
        fields: { currentPassword: 'Your current password is not correct' },
      });
    }

    return this.database.client.user.update({
      where: { id: user.id },
      data: { passwordHash: await hashPassword(input.newPassword), mustChangePassword: false },
    });
  }
}
