import { historyPageSchema } from '@workcharter/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eraseUser, exportUser } from '../src/cli/user-data.js';
import { DatabaseService } from '../src/database/database.service.js';
import { startApp, type TestApp } from './app.js';
import { account, createSpace, getItem, type Session, setUp } from './session.js';

let server: TestApp;
let database: DatabaseService;
let admin: Session;
let member: Session;

beforeAll(async () => {
  server = await startApp();
  database = server.app.get(DatabaseService);
  admin = await setUp(server);
  const spaceId = await createSpace(admin, 'Marketing');
  await admin
    .post('/api/v1/projects')
    .send({ spaceId, name: 'Website', key: 'WEB', template: 'SIMPLE', visibility: 'ORGANISATION' })
    .expect(201);
  const mia = await account(server, admin, 'Mia');
  // a comma, as names are listed with commas between them in an item's history
  await database.client.user.update({ where: { id: mia.id }, data: { name: 'Lee, Mia' } });
  member = mia.session;
  await admin.post('/api/v1/projects/WEB/items').send({ title: 'Write the copy' }).expect(201);
  await admin
    .patch('/api/v1/items/WEB-1')
    .send({ assigneeIds: [mia.id] })
    .expect(200);
  await member.post('/api/v1/items/WEB-1/comments').send({ body: 'On it' }).expect(201);
});

afterAll(async () => {
  await server.stop();
});

describe('one person’s data', () => {
  it('can be exported without anything that signs them in', async () => {
    const data = await exportUser(database, 'MIA@example.com');

    expect(data).toMatchObject({
      name: 'Lee, Mia',
      assignments: [{ item: { title: 'Write the copy' } }],
      comments: [{ body: 'On it' }],
    });
    expect(JSON.stringify(data)).not.toMatch(/password|hash/i);
    expect(await exportUser(database, 'nobody@example.com')).toBeNull();
  });

  it('can be erased, leaving their work under a placeholder', async () => {
    const placeholder = await eraseUser(database, 'mia@example.com');

    await member.get('/api/v1/auth/me').expect(401);
    expect(await exportUser(database, 'mia@example.com')).toBeNull();
    const item = await getItem(admin, 'WEB-1');
    expect(item.assignees.map(({ name }) => name)).toEqual([placeholder]);
    const history = await admin.get('/api/v1/items/WEB-1/history').expect(200);
    const { events } = historyPageSchema.parse(history.body);
    expect(events.find((event) => event.field === 'assignees')?.newValue).toBe(placeholder);
    expect(JSON.stringify(events)).not.toContain('Mia');
  });

  it('answers a sign-in to the erased account like any wrong password', async () => {
    const erased = await database.client.user.findFirstOrThrow({
      where: { email: { startsWith: 'removed-' } },
    });

    await admin
      .post('/api/v1/auth/login')
      .send({ email: erased.email, password: 'a guess' })
      .expect(401);
  });

  it('keeps the last admin', async () => {
    await expect(eraseUser(database, 'ada@example.com')).rejects.toThrow('only active admin');
  });
});

describe('everything', () => {
  it('can be downloaded by an admin, without anything that signs people in', async () => {
    const response = await admin.get('/api/v1/export').expect(200);

    expect(response.headers['content-disposition']).toContain('workcharter.json');
    expect(response.body).toMatchObject({
      organisationName: expect.any(String),
      projects: [{ key: 'WEB' }],
      items: [{ title: 'Write the copy', comments: [{ body: 'On it' }] }],
    });
    expect(response.text ?? JSON.stringify(response.body)).not.toMatch(/passwordHash|argon2/);
  });

  it('is refused to anyone else', async () => {
    const other = await account(server, admin, 'Max');

    await other.session.get('/api/v1/export').expect(404);
  });
});
