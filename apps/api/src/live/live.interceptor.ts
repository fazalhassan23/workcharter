import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { finalize, type Observable, tap } from 'rxjs';
import { SharedPages } from '../items/shared-pages.js';
import { LiveGateway } from './live.gateway.js';

/** Announces every successful change made under a project or one of its items. */
@Injectable()
export class LiveInterceptor implements NestInterceptor {
  constructor(
    private readonly live: LiveGateway,
    private readonly pages: SharedPages,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();
    const { method, params } = context.switchToHttp().getRequest<Request>();
    if (method === 'GET') return next.handle();

    const { key, itemKey } = params;
    const name = typeof key === 'string' ? key : String(itemKey ?? '').split('-')[0];
    const project = name?.toUpperCase();

    return next.handle().pipe(
      tap(() => {
        if (project) this.live.changed(project);
      }),
      // even a refused change may have saved part of what was asked
      finalize(() => this.pages.forget(project || undefined)),
    );
  }
}
