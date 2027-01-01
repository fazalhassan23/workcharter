import { issuedPasswordSchema, itemSchema, projectSchema, spaceSchema } from '@workcharter/shared';
import request from 'supertest';
import type { TestApp } from './app.js';

export const PASSWORD = 'a much better password';

export type Session = ReturnType<typeof browser>;

/** Keeps its own cookies, like one person's browser. */
export function browser(server: TestApp) {
  return request.agent(server.app.getHttpServer());
}

export async function setUp(server: TestApp): Promise<Session> {
  const admin = browser(server);
  await admin
    .post('/api/v1/setup')
    .send({
      code: server.setupCode,
      organisationName: 'Acme',
      name: 'Ada',
      email: 'ada@example.com',
      password: PASSWORD,
    })
    .expect(201);
  return admin;
}

/** An account that has already replaced its temporary password. */
export async function account(server: TestApp, admin: Session, name: string, role = 'MEMBER') {
  const email = `${name.toLowerCase()}@example.com`;
  const created = await admin.post('/api/v1/users').send({ name, email, role }).expect(201);
  const { user, temporaryPassword } = issuedPasswordSchema.parse(created.body);
  const session = browser(server);
  await session.post('/api/v1/auth/login').send({ email, password: temporaryPassword }).expect(200);
  await session
    .post('/api/v1/auth/change-password')
    .send({ currentPassword: temporaryPassword, newPassword: PASSWORD })
    .expect(200);
  return { id: user.id, session };
}

export async function createSpace(session: Session, name: string): Promise<string> {
  const response = await session.post('/api/v1/spaces').send({ name }).expect(201);
  return spaceSchema.parse(response.body).id;
}

export async function getProject(session: Session, key: string) {
  const response = await session.get(`/api/v1/projects/${key}`).expect(200);
  return projectSchema.parse(response.body);
}

export async function getItem(session: Session, key: string) {
  const response = await session.get(`/api/v1/items/${key}`).expect(200);
  return itemSchema.parse(response.body);
}
