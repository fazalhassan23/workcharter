import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ConfigModule, ENV } from './config/config.module.js';
import type { Env } from './config/env.js';
import { DatabaseModule } from './database/database.module.js';
import { SystemModule } from './system/system.module.js';

@Module({
  imports: [
    ConfigModule,
    DatabaseModule,
    SystemModule,
    ServeStaticModule.forRootAsync({
      inject: [ENV],
      useFactory: (env: Env) =>
        env.WEB_ROOT ? [{ rootPath: env.WEB_ROOT, exclude: ['/api/{*path}'] }] : [],
    }),
  ],
})
export class AppModule {}
