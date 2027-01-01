import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { NOTIFICATION_PHRASES } from '@workcharter/shared';
import { createTransport, type Transporter } from 'nodemailer';
import { ENV } from '../config/config.module.js';
import type { Env } from '../config/env.js';
import { DatabaseService } from '../database/database.service.js';
import { visibleTo } from '../projects/permissions.js';

const EVERY_MS = 5000;
/** Older news is not worth an email, say after a mail server was down for days. */
const WORTH_SENDING_MS = 24 * 60 * 60 * 1000;

/**
 * Emails notifications when a mail server is configured. It works from the database,
 * so nothing is lost if the server restarts or the mail server is briefly away.
 */
@Injectable()
export class MailerService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(MailerService.name);
  private transport?: Transporter;
  private timer?: NodeJS.Timeout;
  private sending: Promise<void> = Promise.resolve();
  private busy = false;

  constructor(
    private readonly database: DatabaseService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.env.SMTP_URL) return;
    this.transport = createTransport(this.env.SMTP_URL);
    this.timer = setInterval(() => {
      if (this.busy) return;
      this.busy = true;
      this.sending = this.sendWaiting()
        .catch((error: unknown) => {
          // the message could quote the mail server's address with its password
          const name = error instanceof Error ? error.name : 'unknown error';
          this.logger.warn(`Could not send notification emails (${name}); will try again`);
        })
        .finally(() => {
          this.busy = false;
        });
    }, EVERY_MS);
  }

  async onApplicationShutdown(): Promise<void> {
    clearInterval(this.timer);
    await this.sending;
    this.transport?.close();
  }

  private async sendWaiting(): Promise<void> {
    const waiting = await this.database.client.notification.findMany({
      where: {
        emailedAt: null,
        readAt: null,
        createdAt: { gt: new Date(Date.now() - WORTH_SENDING_MS) },
      },
      include: { user: true, actor: true, item: { include: { project: true } } },
      orderBy: { createdAt: 'asc' },
      take: 50,
    });

    for (const { id, kind, user, actor, item } of waiting) {
      // access may have been taken away since the notification was made
      const allowed =
        user.active &&
        (await this.database.client.project.count({
          where: { AND: [{ id: item.projectId }, visibleTo(user)] },
        })) > 0;
      if (allowed && !item.deletedAt) {
        const itemKey = `${item.project.key}-${item.number}`;
        const line = `${actor.name} ${NOTIFICATION_PHRASES[kind]} ${itemKey} ${item.title}`;
        const link = this.env.PUBLIC_URL
          ? `\n\n${new URL(`/items/${itemKey}`, this.env.PUBLIC_URL).href}`
          : '';
        await this.transport?.sendMail({
          from: this.env.MAIL_FROM,
          to: { name: user.name, address: user.email },
          subject: line,
          text: `${line}${link}`,
        });
      }
      await this.database.client.notification.update({
        where: { id },
        data: { emailedAt: new Date() },
      });
    }
  }
}
