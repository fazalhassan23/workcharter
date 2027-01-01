import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { type Observable, tap } from 'rxjs';
import { LiveGateway } from './live.gateway.js';

/** Announces every successful change made under a project or one of its items. */
@Injectable()
export class LiveInterceptor implements NestInterceptor {
  constructor(private readonly live: LiveGateway) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();
    const { method, params } = context.switchToHttp().getRequest<Request>();
    const { key, itemKey } = params;
    const project = typeof key === 'string' ? key : String(itemKey ?? '').split('-')[0];
    if (method === 'GET' || !project) return next.handle();

    return next.handle().pipe(tap(() => this.live.changed(project.toUpperCase())));
  }
}
