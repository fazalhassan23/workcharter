import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { CookieOptions, Request, Response } from 'express';
import { DatabaseService } from '../database/database.service.js';
import type { User } from '../generated/prisma/client.js';

const COOKIE = 'workcharter_session';
const LIFETIME_MS = 14 * 24 * 60 * 60 * 1000;

// only a digest is stored, so a copy of the database cannot be used to sign in
const digest = (token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class SessionService {
  constructor(private readonly database: DatabaseService) {}

  async start(userId: string, request: Request, response: Response): Promise<void> {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + LIFETIME_MS);

    await this.database.client.session.deleteMany({
      where: { userId, expiresAt: { lt: new Date() } },
    });
    await this.database.client.session.create({
      data: { tokenHash: digest(token), userId, expiresAt },
    });

    response.cookie(COOKIE, token, { ...cookieOptions(request), expires: expiresAt });
  }

  findUser(request: Request): Promise<User | null> {
    return this.findByToken(readToken(request));
  }

  /** For connections that bring their cookies as a plain header. */
  findByCookieHeader(header = ''): Promise<User | null> {
    const pair = header.split('; ').find((each) => each.startsWith(`${COOKIE}=`));
    return this.findByToken(pair?.slice(COOKIE.length + 1));
  }

  private async findByToken(token: string | undefined): Promise<User | null> {
    if (!token) return null;

    const session = await this.database.client.session.findUnique({
      where: { tokenHash: digest(token) },
      include: { user: true },
    });
    if (!session || session.expiresAt < new Date() || !session.user.active) return null;
    return session.user;
  }

  async end(request: Request, response: Response): Promise<void> {
    const token = readToken(request);
    if (token) {
      await this.database.client.session.deleteMany({ where: { tokenHash: digest(token) } });
    }
    response.clearCookie(COOKIE, cookieOptions(request));
  }

  /** Signs the user out everywhere. */
  async endAll(userId: string): Promise<void> {
    await this.database.client.session.deleteMany({ where: { userId } });
  }
}

function readToken(request: Request): string | undefined {
  const cookies = request.cookies as Record<string, string | undefined>;
  return cookies[COOKIE];
}

function cookieOptions(request: Request): CookieOptions {
  // `secure` follows the request because installs on a local network use plain HTTP
  return { httpOnly: true, sameSite: 'strict', secure: request.secure, path: '/' };
}
