import { Body, Controller, Get, HttpCode, Post, Req, Res } from '@nestjs/common';
import {
  type ChangePasswordInput,
  changePasswordSchema,
  type SignInInput,
  signInSchema,
  type User,
} from '@workcharter/shared';
import type { Request, Response } from 'express';
import { ZodPipe } from '../common/zod.pipe.js';
import type { User as UserRecord } from '../generated/prisma/client.js';
import { toUser } from '../users/to-user.js';
import { AuthService } from './auth.service.js';
import { AllowTemporaryPassword, CurrentUser, Public } from './decorators.js';
import { GuessingLimit } from './limits.js';
import { SessionService } from './session.service.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionService,
  ) {}

  @Public()
  @GuessingLimit()
  @Post('login')
  @HttpCode(200)
  async signIn(
    @Body(new ZodPipe(signInSchema)) input: SignInInput,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<User> {
    const user = await this.auth.checkCredentials(input);
    await this.sessions.start(user.id, request, response);
    return toUser(user);
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  async signOut(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.sessions.end(request, response);
  }

  @AllowTemporaryPassword()
  @Get('me')
  me(@CurrentUser() user: UserRecord): User {
    return toUser(user);
  }

  @AllowTemporaryPassword()
  @GuessingLimit()
  @Post('change-password')
  @HttpCode(200)
  async changePassword(
    @CurrentUser() user: UserRecord,
    @Body(new ZodPipe(changePasswordSchema)) input: ChangePasswordInput,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<User> {
    const updated = await this.auth.changePassword(user, input);
    await this.sessions.endAll(user.id);
    await this.sessions.start(user.id, request, response);
    return toUser(updated);
  }
}
