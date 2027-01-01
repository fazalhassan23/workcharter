import { myItemSchema } from '@workcharter/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startApp, type TestApp } from './app.js';
import { account, createSpace, getProject, type Session, setUp } from './session.js';

let server: TestApp;
let admin: Session;
let member: Session;
let memberId: string;

const mine = async () => {
  const response = await member.get('/api/v1/my-work').expect(200);
  return myItemSchema.array().parse(response.body);
};

beforeAll(async () => {
  server = await startApp();
  admin = await setUp(server);
  const spaceId = await createSpace(admin, 'Marketing');
  await admin
    .post('/api/v1/projects')
    .send({ spaceId, name: 'Website', key: 'WEB', template: 'SIMPLE', visibility: 'ORGANISATION' })
    .expect(201);
  ({ id: memberId, session: member } = await account(server, admin, 'Mia'));
  for (const title of ['Someday', 'Soon', 'Finished', 'Not mine']) {
    await admin.post('/api/v1/projects/WEB/items').send({ title }).expect(201);
  }
  for (const key of ['WEB-1', 'WEB-2', 'WEB-3']) {
    await admin
      .patch(`/api/v1/items/${key}`)
      .send({ assigneeIds: [memberId] })
      .expect(200);
  }
  await admin.patch('/api/v1/items/WEB-2').send({ dueDate: '2030-01-01' }).expect(200);
  const { statuses } = await getProject(admin, 'WEB');
  const done = statuses.find((status) => status.category === 'DONE');
  await admin.patch('/api/v1/items/WEB-3').send({ statusId: done?.id }).expect(200);
});

afterAll(async () => {
  await server.stop();
});

describe('my work', () => {
  it('lists open items assigned to me, the soonest due first', async () => {
    expect((await mine()).map(({ title }) => title)).toEqual(['Soon', 'Someday']);
  });

  it('forgets a project I can no longer see', async () => {
    await admin.patch('/api/v1/projects/WEB').send({ visibility: 'PRIVATE' }).expect(200);

    expect(await mine()).toEqual([]);
  });
});
