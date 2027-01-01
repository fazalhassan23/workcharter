import { Controller, Get, Inject, Res } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import type { Health } from '@workcharter/shared';
import type { Response } from 'express';
import { Public } from '../auth/decorators.js';
import { ENV } from '../config/config.module.js';
import type { Env } from '../config/env.js';
import { DatabaseService } from '../database/database.service.js';

@Public()
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(
    private readonly database: DatabaseService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  @Get()
  async check(@Res({ passthrough: true }) response: Response): Promise<Health> {
    const up = await this.database.isReachable();
    // Docker and load balancers only look at the status code
    response.status(up ? 200 : 503);

    return {
      status: up ? 'ok' : 'degraded',
      database: up ? 'up' : 'down',
      version: this.env.APP_VERSION,
    };
  }
}
