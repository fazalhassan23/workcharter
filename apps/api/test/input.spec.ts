import { afterAll, beforeAll, describe, it } from 'vitest';
import { startApp, type TestApp } from './app.js';
import { createSpace, type Session, setUp } from './session.js';

let server: TestApp;
let admin: Session;

beforeAll(async () => {
  server = await startApp();
  admin = await setUp(server);
  const spaceId = await createSpace(admin, 'Marketing');
  await admin
    .post('/api/v1/projects')
    .send({ spaceId, name: 'Website', key: 'WEB', template: 'SIMPLE', visibility: 'ORGANISATION' })
    .expect(201);
  await admin.post('/api/v1/projects/WEB/items').send({ title: 'First' }).expect(201);
});

afterAll(async () => {
  await server.stop();
});

describe('input the database cannot hold', () => {
  it('is refused, wherever it is', async () => {
    await admin.post('/api/v1/spaces').send({ name: 'a\0b' }).expect(400);
    await admin.post('/api/v1/items/WEB-1/comments').send({ body: 'a\0b' }).expect(400);
    await admin.get('/api/v1/search?q=%00%00').expect(400);
    await admin.get('/api/v1/projects/%00').expect(400);
    await admin.patch('/api/v1/items/WEB-1').send({ dueDate: '0000-01-01' }).expect(400);
  });
});
