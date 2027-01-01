import 'reflect-metadata';
import { execFileSync } from 'node:child_process';
import { Logger } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { APP_OPTIONS, configureApp } from '../src/app.setup.js';

export interface TestApp {
  app: NestExpressApplication;
  postgres: StartedPostgreSqlContainer;
  setupCode: string;
  stop: () => Promise<void>;
}

/** The real application on an empty, migrated database. */
export async function startApp(): Promise<TestApp> {
  const postgres = await new PostgreSqlContainer('postgres:17-alpine').start();
  process.env.DATABASE_URL = postgres.getConnectionUri();
  execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], { stdio: 'pipe' });

  // the code is only ever printed, so read it from the log like an operator would
  const log = vi.spyOn(Logger.prototype, 'log');
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = module.createNestApplication<NestExpressApplication>(APP_OPTIONS);
  configureApp(app);
  await app.init();
  const setupCode = /Setup code: (\w+)/.exec(log.mock.calls.join('\n'))?.[1] ?? '';
  log.mockRestore();

  const stop = async () => {
    await app.close();
    await postgres.stop();
  };
  return { app, postgres, setupCode, stop };
}
