import { notificationSchema } from '@workcharter/shared';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { startApp, type TestApp } from './app.js';
import { startMailServer } from './mail-server.js';
import { account, createSpace, type Session, setUp } from './session.js';

let server: TestApp;
let mail: Awaited<ReturnType<typeof startMailServer>>;
let admin: Session;
let mia: { id: string; session: Session };
let sid: { id: string; session: Session };

const ITEM = '/api/v1/items/WEB-1';

async function inbox(session: Session) {
  const response = await session.get('/api/v1/notifications').expect(200);
  return z.array(notificationSchema).parse(response.body);
}

const kinds = async (session: Session) => (await inbox(session)).map(({ kind }) => kind);

beforeAll(async () => {
  mail = await startMailServer();
  process.env.SMTP_URL = mail.url;
  process.env.PUBLIC_URL = 'https://work.example.com';
  server = await startApp();
  admin = await setUp(server);
  mia = await account(server, admin, 'Mia');
  sid = await account(server, admin, 'Sid', 'GUEST');

  const spaceId = await createSpace(admin, 'Marketing');
  await admin
    .post('/api/v1/projects')
    .send({ spaceId, name: 'Website', key: 'WEB', template: 'SIMPLE', visibility: 'ORGANISATION' })
    .expect(201);
  await admin.post('/api/v1/projects/WEB/items').send({ title: 'Write the copy' }).expect(201);
});

afterAll(async () => {
  await server.stop();
  mail.stop();
});

describe('notifications', () => {
  it('tells people when they are assigned, mentioned or watching, and emails them', async () => {
    await admin
      .patch(ITEM)
      .send({ assigneeIds: [mia.id] })
      .expect(200);
    expect(await kinds(mia.session)).toEqual(['ASSIGNED']);

    await admin.post(`${ITEM}/comments`).send({ body: '@Mia please look' }).expect(201);
    await admin.patch(ITEM).send({ title: 'Write the words' }).expect(200);
    expect(await kinds(mia.session)).toEqual(['CHANGED', 'MENTIONED', 'ASSIGNED']);
    // the person who did it all hears nothing
    expect(await kinds(admin)).toEqual([]);

    await mia.session.post(`${ITEM}/comments`).send({ body: 'Done' }).expect(201);
    expect(await kinds(admin)).toEqual(['COMMENTED']);

    await vi.waitFor(() => expect(mail.messages).toHaveLength(4), { timeout: 15_000 });
    expect(mail.messages.join()).toContain('https://work.example.com/items/WEB-1');
  });

  it('stops after someone stops watching, and marks as read', async () => {
    await mia.session.delete(`${ITEM}/watch`).expect(200);
    await admin.patch(ITEM).send({ priority: 'HIGH' }).expect(200);
    expect(await inbox(mia.session)).toHaveLength(3);

    await mia.session.post('/api/v1/notifications/read').expect(204);
    expect((await inbox(mia.session)).every(({ read }) => read)).toBe(true);
  });

  it('says nothing to people who cannot see the project', async () => {
    await admin.post(`${ITEM}/comments`).send({ body: '@Sid hello' }).expect(201);
    expect(await inbox(sid.session)).toEqual([]);
    await sid.session.get(`${ITEM}/watch`).expect(404);
  });
});
