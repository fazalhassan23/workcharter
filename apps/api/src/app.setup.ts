import type { NestApplicationOptions } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';
import { ENV } from './config/config.module.js';
import { refuseNullCharacters } from './common/null-characters.js';
import type { Env } from './config/env.js';

/** Only `configureApp` decides which request bodies are read. */
// Nest types these options as a class, but a plain object is how they are passed
// oxlint-disable-next-line typescript/no-unsafe-class-instance-assignment
export const APP_OPTIONS: NestApplicationOptions = { bodyParser: false };

/** Settings shared by the server and the integration tests. */
export function configureApp(app: NestExpressApplication): void {
  const { TRUST_PROXY } = app.get<Env>(ENV);
  if (TRUST_PROXY) app.set('trust proxy', 1);

  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(cookieParser());
  // JSON only: another site cannot send it without the browser asking permission first
  // larger than the default so that a CSV file fits
  app.useBodyParser('json', { limit: '3mb' });
  app.use(refuseNullCharacters);
  app.setGlobalPrefix('api/v1');
  app.enableShutdownHooks();
}

function securityHeaders(_request: Request, response: Response, next: NextFunction): void {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'");
  next();
}
