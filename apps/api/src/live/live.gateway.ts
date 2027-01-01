import { SkipThrottle } from '@nestjs/throttler';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { LIVE_PATH, projectKeySchema } from '@workcharter/shared';
import type { Server, Socket } from 'socket.io';
import { Public } from '../auth/decorators.js';
import { SessionService } from '../auth/session.service.js';
import { ProjectAccess } from '../projects/access.service.js';

const room = (projectKey: string) => `project:${projectKey}`;

/**
 * Tells browsers that a project changed, so that they ask for it again. The message
 * carries no data: what each person gets back is decided by the usual checks.
 */
@WebSocketGateway({ path: LIVE_PATH })
export class LiveGateway {
  @WebSocketServer()
  private readonly server!: Server;

  constructor(
    private readonly sessions: SessionService,
    private readonly access: ProjectAccess,
  ) {}

  // the HTTP guards cannot read a socket, so the session is checked here
  @Public()
  @SkipThrottle()
  @SubscribeMessage('watch')
  async watch(
    @ConnectedSocket() socket: Socket,
    @MessageBody() projectKey: unknown,
  ): Promise<boolean> {
    const key = projectKeySchema.safeParse(projectKey);
    const user = await this.sessions.findByCookieHeader(socket.handshake.headers.cookie);
    if (!key.success || !user) return false;
    try {
      await this.access.find(user, key.data);
    } catch {
      return false;
    }
    await socket.join(room(key.data));
    return true;
  }

  changed(projectKey: string): void {
    this.server.to(room(projectKey)).emit('changed');
  }
}
