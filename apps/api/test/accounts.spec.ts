import { apiErrorSchema, issuedPasswordSchema, userSchema } from '@workcharter/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { resetAdmin } from '../src/cli/reset-admin.js';
import { DatabaseService } from '../src/database/database.service.js';
import { startApp, type TestApp } from './app.js';

const admin = { name: 'Ada', email: 'ada@example.com', password: 'correct horse battery' };
const NEW_PASSWORD = 'a much better password';

describe('setup and accounts', () => {
  let server: TestApp;
  let adminSession: ReturnType<typeof browser>;
  let adminId: string;

  /** Keeps its own cookies, and its own address for rate limiting. */
  function browser() {
    return request.agent(server.app.getHttpServer());
  }

  async function signIn(email: string, password: string) {
    const session = browser();
    await session
      .post('/api/v1/auth/login')
      .set('X-Forwarded-For', fromNewAddress())
      .send({ email, password })
      .expect(200);
    return session;
  }

  async function createUser(email: string, role = 'MEMBER') {
    const response = await adminSession
      .post('/api/v1/users')
      .send({ name: email, email, role })
      .expect(201);
    return issuedPasswordSchema.parse(response.body);
  }

  /** An account that has already replaced its temporary password. */
  async function signedInUser(email: string, role = 'MEMBER') {
    const { user, temporaryPassword } = await createUser(email, role);
    const session = await signIn(email, temporaryPassword);
    await session
      .post('/api/v1/auth/change-password')
      .set('X-Forwarded-For', fromNewAddress())
      .send({ currentPassword: temporaryPassword, newPassword: NEW_PASSWORD })
      .expect(200);
    return { user, session };
  }

  beforeAll(async () => {
    // lets tests send from different addresses, so they do not share a rate limit
    process.env.TRUST_PROXY = 'true';
    server = await startApp();
  });

  afterAll(async () => {
    await server?.stop();
  });

  let address = 0;
  const fromNewAddress = () => `10.0.0.${++address}`;

  it('needs setting up when new', async () => {
    const response = await browser().get('/api/v1/setup/status').expect(200);

    expect(response.body).toEqual({ required: true, organisationName: null });
  });

  it('creates no account without the setup code', async () => {
    await browser()
      .post('/api/v1/setup')
      .send({ ...admin, organisationName: 'Acme', code: 'WRONG' })
      .expect(403);

    await browser().post('/api/v1/auth/login').send(admin).expect(401);
  });

  it('creates the first admin and signs them in', async () => {
    adminSession = browser();
    await adminSession
      .post('/api/v1/setup')
      .send({ ...admin, organisationName: 'Acme', code: server.setupCode.toLowerCase() })
      .expect(201);

    const me = await adminSession.get('/api/v1/auth/me').expect(200);

    expect(me.body).toMatchObject({ email: admin.email, role: 'ADMIN' });
    expect(me.body).not.toHaveProperty('passwordHash');
    adminId = userSchema.parse(me.body).id;
  });

  it('cannot be set up twice', async () => {
    await browser()
      .post('/api/v1/setup')
      .send({ ...admin, organisationName: 'Other', code: server.setupCode })
      .expect(409);

    const response = await browser().get('/api/v1/setup/status');
    expect(response.body).toEqual({ required: false, organisationName: 'Acme' });
  });

  it('sets a session cookie that scripts and other sites cannot use', async () => {
    const response = await browser()
      .post('/api/v1/auth/login')
      .set('X-Forwarded-For', fromNewAddress())
      .send(admin)
      .expect(200);

    const cookie = response.headers['set-cookie']?.[0];
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
    expect(cookie).not.toContain('Secure');
  });

  it('says nothing about which part of a sign-in was wrong', async () => {
    const wrongPassword = await browser()
      .post('/api/v1/auth/login')
      .send({ email: admin.email, password: 'nope' })
      .expect(401);
    const unknownEmail = await browser()
      .post('/api/v1/auth/login')
      .send({ email: 'nobody@example.com', password: 'nope' })
      .expect(401);

    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });

  it('requires a session', async () => {
    await browser().get('/api/v1/users').expect(401);
    await browser().get('/api/v1/auth/me').expect(401);
  });

  it('makes a new account replace its temporary password first', async () => {
    const { temporaryPassword } = await createUser('new@example.com', 'ADMIN');
    const session = await signIn('new@example.com', temporaryPassword);

    const refused = await session.get('/api/v1/users').expect(403);
    expect(refused.body).toMatchObject({ code: 'password_change_required' });

    await session
      .post('/api/v1/auth/change-password')
      .send({ currentPassword: temporaryPassword, newPassword: NEW_PASSWORD })
      .expect(200);
    await session.get('/api/v1/users').expect(200);
  });

  it('hides account management from people who are not admins', async () => {
    const { session } = await signedInUser('member@example.com');

    await session.get('/api/v1/users').expect(404);
    await session
      .post('/api/v1/users')
      .send({ name: 'Eve', email: 'eve@example.com', role: 'ADMIN' })
      .expect(404);
  });

  it('refuses a second account with the same email address', async () => {
    const response = await adminSession
      .post('/api/v1/users')
      .send({ name: 'Ada again', email: 'ADA@example.com', role: 'MEMBER' })
      .expect(409);

    expect(response.body).toHaveProperty('fields.email');
  });

  it('explains which fields are not valid', async () => {
    const response = await adminSession
      .post('/api/v1/users')
      .send({ name: '', email: 'nope', role: 'OWNER' })
      .expect(400);

    const { fields } = apiErrorSchema.parse(response.body);
    expect(Object.keys(fields ?? {})).toEqual(['name', 'email', 'role']);
  });

  it('ignores a form submitted by another site', async () => {
    await adminSession
      .post('/api/v1/users')
      .type('form')
      .send({ name: 'Eve', email: 'eve@example.com', role: 'ADMIN' })
      .expect(400);
  });

  it('signs a deactivated account out and keeps it out', async () => {
    const { user, session } = await signedInUser('leaver@example.com');

    await adminSession.patch(`/api/v1/users/${user.id}`).send({ active: false }).expect(200);

    await session.get('/api/v1/auth/me').expect(401);
    await browser()
      .post('/api/v1/auth/login')
      .set('X-Forwarded-For', fromNewAddress())
      .send({ email: user.email, password: NEW_PASSWORD })
      .expect(401);
  });

  it('signs an account out when its password is reset', async () => {
    const { user, session } = await signedInUser('forgetful@example.com');

    const response = await adminSession.post(`/api/v1/users/${user.id}/reset-password`).expect(200);

    await session.get('/api/v1/auth/me').expect(401);
    const { temporaryPassword } = issuedPasswordSchema.parse(response.body);
    const again = await signIn(user.email, temporaryPassword);
    const me = await again.get('/api/v1/auth/me').expect(200);
    expect(me.body).toMatchObject({ mustChangePassword: true });
  });

  it('ends the session on sign-out', async () => {
    const { session } = await signedInUser('tidy@example.com');

    await session.post('/api/v1/auth/logout').expect(204);

    await session.get('/api/v1/auth/me').expect(401);
  });

  it('limits each account on its own, however many share its address', async () => {
    const office = fromNewAddress();
    const { session: busy } = await signedInUser('busy@example.com');
    const { session: colleague } = await signedInUser('colleague@example.com');
    const ask = (who: typeof busy) => who.get('/api/v1/auth/me').set('X-Forwarded-For', office);

    for (let i = 0; i < 600; i++) await ask(busy).expect(200);

    await ask(busy).expect(429);
    await ask(colleague).expect(200);
    // and moving to another address does not give a fresh allowance
    await busy.get('/api/v1/auth/me').set('X-Forwarded-For', fromNewAddress()).expect(429);
  });

  it('keeps at least one active admin', async () => {
    const response = await adminSession.get('/api/v1/users').expect(200);
    const admins = z.array(userSchema).parse(response.body);
    for (const other of admins.filter((user) => user.role === 'ADMIN' && user.id !== adminId)) {
      await adminSession.patch(`/api/v1/users/${other.id}`).send({ role: 'MEMBER' }).expect(200);
    }

    await adminSession.patch(`/api/v1/users/${adminId}`).send({ role: 'MEMBER' }).expect(409);
    await adminSession.patch(`/api/v1/users/${adminId}`).send({ active: false }).expect(409);
  });

  it('lets the server operator reset a locked-out admin', async () => {
    const database = server.app.get(DatabaseService);

    const password = await resetAdmin(database, admin.email.toUpperCase());

    await adminSession.get('/api/v1/auth/me').expect(401);
    adminSession = await signIn(admin.email, password ?? '');
    expect(await resetAdmin(database, 'member@example.com')).toBeNull();
  });

  it('limits how fast passwords can be guessed', async () => {
    const from = fromNewAddress();
    const attempt = () =>
      browser()
        .post('/api/v1/auth/login')
        .set('X-Forwarded-For', from)
        .send({ email: admin.email, password: 'guess' });

    for (let i = 0; i < 10; i++) await attempt().expect(401);

    await attempt().expect(429);
  });
});
