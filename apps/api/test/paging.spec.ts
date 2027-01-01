import { historyPageSchema, ITEM_PAGE, itemPageSchema } from '@workcharter/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startApp, type TestApp } from './app.js';
import { createSpace, type Session, setUp } from './session.js';

let server: TestApp;
let admin: Session;

const TOTAL = ITEM_PAGE + 5;

async function page(query = '') {
  const response = await admin.get(`/api/v1/projects/WEB/items${query}`).expect(200);
  return itemPageSchema.parse(response.body);
}

async function history(query = '') {
  const response = await admin.get(`/api/v1/items/WEB-1/history${query}`).expect(200);
  return historyPageSchema.parse(response.body);
}

beforeAll(async () => {
  server = await startApp();
  admin = await setUp(server);
  const spaceId = await createSpace(admin, 'Marketing');
  await admin
    .post('/api/v1/projects')
    .send({ spaceId, name: 'Website', key: 'WEB', template: 'SIMPLE', visibility: 'ORGANISATION' })
    .expect(201);
  const rows = Array.from({ length: TOTAL }, (_, index) => `Item ${index + 1}`);
  await admin
    .post('/api/v1/projects/WEB/import')
    .send({ csv: ['Title', ...rows].join('\n'), preview: false })
    .expect(200);
});

afterAll(async () => {
  await server.stop();
});

describe('paging', () => {
  it('gives every item exactly once, a page at a time in manual order', async () => {
    const first = await page();
    expect(first.items).toHaveLength(ITEM_PAGE);
    expect(first.next).toBe(`WEB-${ITEM_PAGE}`);

    // the item we stopped at can go without losing our place
    await admin.delete(`/api/v1/items/${first.next}`).expect(204);
    const second = await page(`?after=${first.next}`);

    expect(second.next).toBeNull();
    expect(second.items.map(({ key }) => key)).toEqual(
      Array.from({ length: TOTAL - ITEM_PAGE }, (_, i) => `WEB-${ITEM_PAGE + 1 + i}`),
    );
  });

  it('gives history newest first, going back a page at a time', async () => {
    for (let change = 1; change <= 55; change += 1) {
      await admin
        .patch('/api/v1/items/WEB-1')
        .send({ title: `Title ${change}` })
        .expect(200);
    }

    const newest = await history();
    const oldest = await history(`?before=${newest.next}`);

    expect(newest.events).toHaveLength(50);
    expect(oldest.events).toHaveLength(6);
    expect(oldest.events.at(-1)?.field).toBe('created');
    expect(oldest.next).toBeNull();
  });
});
