import { importResultSchema, itemSummarySchema } from '@workcharter/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { startApp, type TestApp } from './app.js';
import { account, createSpace, type Session, setUp } from './session.js';

let server: TestApp;
let admin: Session;
let member: Session;

const CSV = [
  'Summary,Status,Assignees,Points,Reviewed',
  'Write the copy,To do,mia@example.com,3,yes',
  'Design the hero,Nowhere,,1,no',
  ',To do,,2,',
  '"=SUM(A1)",to do,Mia,,',
].join('\n');

const mapping = (reviewed: string) => ({
  title: 'Summary',
  status: 'Status',
  assignees: 'Assignees',
  points: 'Points',
  [reviewed]: 'Reviewed',
});

let reviewed: string;

beforeAll(async () => {
  server = await startApp();
  admin = await setUp(server);
  member = (await account(server, admin, 'Mia')).session;
  const spaceId = await createSpace(admin, 'Marketing');
  await admin
    .post('/api/v1/projects')
    .send({ spaceId, name: 'Website', key: 'WEB', template: 'SIMPLE', visibility: 'ORGANISATION' })
    .expect(201);
  const field = await admin
    .post('/api/v1/projects/WEB/fields')
    .send({ name: 'Reviewed', type: 'CHECKBOX' })
    .expect(201);
  reviewed = z.object({ id: z.string() }).parse(field.body).id;
});

afterAll(async () => {
  await server.stop();
});

async function send(body: Record<string, unknown>) {
  const response = await admin.post('/api/v1/projects/WEB/import').send(body).expect(200);
  return importResultSchema.parse(response.body);
}

async function items() {
  const response = await admin.get('/api/v1/projects/WEB/items').expect(200);
  return z.array(itemSummarySchema).parse(response.body);
}

describe('CSV import and export', () => {
  it('previews the columns and the rows that would fail, changing nothing', async () => {
    const result = await send({ csv: CSV });

    // only columns named like their target are guessed
    expect(result.mapping).toEqual({
      status: 'Status',
      assignees: 'Assignees',
      points: 'Points',
      [reviewed]: 'Reviewed',
    });
    expect(result.ready).toBe(0);
    expect(await items()).toEqual([]);
  });

  it('imports the good rows and reports the others', async () => {
    const result = await send({ csv: CSV, mapping: mapping(reviewed), preview: false });

    expect(result.ready).toBe(2);
    expect(result.failures).toEqual([
      { row: 3, message: 'There is no status called Nowhere' },
      { row: 4, message: 'There is no title' },
    ]);
    const [first, second] = await items();
    expect(first).toMatchObject({ key: 'WEB-1', points: 3, custom: { [reviewed]: true } });
    expect(first?.assignees.map(({ name }) => name)).toEqual(['Mia']);
    expect(second).toMatchObject({ key: 'WEB-2', title: '=SUM(A1)' });
  });

  it('exports every item and field, and reads its own file back', async () => {
    const response = await admin.get('/api/v1/projects/WEB/export.csv').expect(200);

    expect(response.headers['content-disposition']).toBe('attachment; filename=WEB.csv');
    expect(response.text).toContain(',Description,Reviewed\n');
    expect(response.text).toContain("'=SUM(A1)");

    const again = await send({ csv: response.text });
    expect(again).toMatchObject({ ready: 2, failures: [] });
  });

  it('is for project leads and admins', async () => {
    await member.get('/api/v1/projects/WEB/export.csv').expect(403);
    await member.post('/api/v1/projects/WEB/import').send({ csv: CSV }).expect(403);
  });
});
