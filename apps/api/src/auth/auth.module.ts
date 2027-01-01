import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthController } from './auth.controller.js';
import { AuthGuard } from './auth.guard.js';
import { AuthService } from './auth.service.js';
import { API_LIMIT } from './limits.js';
import { SessionService } from './session.service.js';

@Global()
@Module({
  imports: [ThrottlerModule.forRoot([API_LIMIT])],
  controllers: [AuthController],
  providers: [
    AuthService,
    SessionService,
    // guards run in this order: limit requests before looking anything up
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
  exports: [SessionService],
})
export class AuthModule {}
