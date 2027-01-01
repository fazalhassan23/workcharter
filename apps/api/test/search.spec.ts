import { searchResultSchema } from '@workcharter/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { startApp, type TestApp } from './app.js';
import { account, createSpace, type Session, setUp } from './session.js';

let server: TestApp;
let admin: Session;
let guest: Session;

async function keys(session: Session, query: string) {
  const response = await session.get('/api/v1/search').query({ q: query }).expect(200);
  return z
    .array(searchResultSchema)
    .parse(response.body)
    .map(({ key }) => key);
}

beforeAll(async () => {
  server = await startApp();
  admin = await setUp(server);
  const invited = await account(server, admin, 'Gus', 'GUEST');
  guest = invited.session;

  const spaceId = await createSpace(admin, 'Marketing');
  for (const [key, name] of [
    ['WEB', 'Website'],
    ['OPS', 'Operations'],
  ]) {
    await admin
      .post('/api/v1/projects')
      .send({ spaceId, name, key, template: 'SIMPLE', visibility: 'ORGANISATION' })
      .expect(201);
  }
  await admin
    .put(`/api/v1/projects/WEB/members/${invited.id}`)
    .send({ role: 'MEMBER' })
    .expect(204);

  await admin.post('/api/v1/projects/WEB/items').send({ title: 'Write the Newsletter' });
  await admin.post('/api/v1/projects/OPS/items').send({ title: 'Renew the certificate' });
  await admin.post('/api/v1/items/OPS-1/comments').send({ body: 'See the newsletter too' });
});

afterAll(async () => {
  await server.stop();
});

describe('search', () => {
  it('finds items by part of a title, a comment or their key', async () => {
    expect(await keys(admin, 'newslet')).toEqual(['OPS-1', 'WEB-1']);
    expect(await keys(admin, 'ops-1')).toEqual(['OPS-1']);
    expect(await keys(admin, 'nothing like this')).toEqual([]);
  });

  it('returns only what the person may see', async () => {
    expect(await keys(guest, 'newslet')).toEqual(['WEB-1']);
    expect(await keys(guest, 'OPS-1')).toEqual([]);
  });

  it('asks for at least two characters', async () => {
    await admin.get('/api/v1/search?q=a').expect(400);
  });
});
