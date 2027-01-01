import { Body, Controller, Get, Post, Req, Res } from '@nestjs/common';
import { type SetupInput, setupSchema, type SetupStatus, type User } from '@workcharter/shared';
import type { Request, Response } from 'express';
import { Public } from '../auth/decorators.js';
import { GuessingLimit } from '../auth/limits.js';
import { SessionService } from '../auth/session.service.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { toUser } from '../users/to-user.js';
import { SetupService } from './setup.service.js';

@Public()
@Controller('setup')
export class SetupController {
  constructor(
    private readonly setup: SetupService,
    private readonly sessions: SessionService,
  ) {}

  @Get('status')
  status(): Promise<SetupStatus> {
    return this.setup.status();
  }

  @GuessingLimit()
  @Post()
  async create(
    @Body(new ZodPipe(setupSchema)) input: SetupInput,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<User> {
    const admin = await this.setup.createFirstAdmin(input);
    await this.sessions.start(admin.id, request, response);
    return toUser(admin);
  }
}
