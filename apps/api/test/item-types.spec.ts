import { customTypeSchema, importResultSchema } from '@workcharter/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startApp, type TestApp } from './app.js';
import { account, createSpace, getItem, type Session, setUp } from './session.js';

let server: TestApp;
let admin: Session;
let member: Session;

const addType = (session: Session, name: string) =>
  session.post('/api/v1/item-types').send({ name });

beforeAll(async () => {
  server = await startApp();
  admin = await setUp(server);
  const spaceId = await createSpace(admin, 'Marketing');
  await admin
    .post('/api/v1/projects')
    .send({ spaceId, name: 'Website', key: 'WEB', template: 'SIMPLE', visibility: 'ORGANISATION' })
    .expect(201);
  member = (await account(server, admin, 'Mia')).session;
});

afterAll(async () => {
  await server.stop();
});

describe('item types added by an admin', () => {
  it('are added by admins only, under a name not taken yet', async () => {
    await addType(member, 'Campaign').expect(404);
    await addType(admin, 'Campaign').expect(201);

    await addType(admin, 'campaign').expect(409);
    await addType(admin, 'Bug').expect(400);
    const list = await member.get('/api/v1/item-types').expect(200);
    expect(list.body).toMatchObject([{ name: 'Campaign' }]);
  });

  it('can be given to items, unlike a type nobody added', async () => {
    const items = '/api/v1/projects/WEB/items';
    await member.post(items).send({ title: 'Spring', type: 'Campaign' }).expect(201);
    await member.post(items).send({ title: 'Summer', type: 'Nonsense' }).expect(400);
    await member.patch('/api/v1/items/WEB-1').send({ type: 'Nonsense' }).expect(400);

    await expect(getItem(member, 'WEB-1')).resolves.toMatchObject({ type: 'Campaign' });
  });

  it('are understood in an imported file', async () => {
    const response = await admin
      .post('/api/v1/projects/WEB/import')
      .send({ csv: 'Title,Type\nAutumn,campaign\nWinter,Nonsense', preview: true })
      .expect(200);

    const { failures } = importResultSchema.parse(response.body);
    expect(failures).toEqual([{ row: 3, message: 'There is no type called Nonsense' }]);
  });

  it('cannot be deleted while an item has them', async () => {
    const list = await admin.get('/api/v1/item-types').expect(200);
    const [type] = customTypeSchema.array().parse(list.body);
    const url = `/api/v1/item-types/${type?.id}`;

    await admin.delete(url).expect(409);
    await admin.patch('/api/v1/items/WEB-1').send({ type: 'TASK' }).expect(200);

    await member.delete(url).expect(404);
    await admin.delete(url).expect(204);
  });
});
