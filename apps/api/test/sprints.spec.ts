import { burndownDaySchema, sprintSchema } from '@workcharter/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { startApp, type TestApp } from './app.js';
import { account, createSpace, getItem, getProject, type Session, setUp } from './session.js';

const today = new Date().toISOString().slice(0, 10);

describe('sprints and reports', () => {
  let server: TestApp;
  let member: Session;
  let done: string;
  const url = '/api/v1/projects/SPR';

  async function createSprint(name: string) {
    const response = await member.post(`${url}/sprints`).send({ name }).expect(201);
    return sprintSchema.parse(response.body);
  }

  const start = (id: string) =>
    member.post(`${url}/sprints/${id}/start`).send({ startDate: today, endDate: today });

  async function latest(id: string) {
    const response = await member.get(`${url}/sprints/${id}/burndown`).expect(200);
    return z.array(burndownDaySchema).parse(response.body).at(-1);
  }

  const change = (key: string, body: object) => member.patch(`/api/v1/items/${key}`).send(body);

  beforeAll(async () => {
    server = await startApp();
    const admin = await setUp(server);
    member = (await account(server, admin, 'Mo')).session;
    const spaceId = await createSpace(member, 'Product');
    await member
      .post('/api/v1/projects')
      .send({ spaceId, name: 'Sprints', key: 'SPR', template: 'SIMPLE', visibility: 'PRIVATE' })
      .expect(201);
    const { statuses } = await getProject(member, 'SPR');
    done = statuses.find((status) => status.category === 'DONE')?.id ?? '';
    for (const title of ['One', 'Two', 'Three']) {
      await member.post(`${url}/items`).send({ title }).expect(201);
    }
  });

  afterAll(async () => {
    await server?.stop();
  });

  it('runs a sprint from planning to velocity', async () => {
    const first = await createSprint('Sprint 1');
    const second = await createSprint('Sprint 2');
    await change('SPR-1', { sprintId: first.id, points: 5 }).expect(200);
    await change('SPR-2', { sprintId: first.id, points: 3 }).expect(200);

    const started = await start(first.id).expect(200);
    expect(started.body).toMatchObject({ state: 'ACTIVE', committedPoints: 8 });
    await start(second.id).expect(409);

    await change('SPR-1', { statusId: done }).expect(200);
    await change('SPR-3', { sprintId: first.id, points: 2 }).expect(200);
    expect(await latest(first.id)).toEqual({ date: today, scope: 10, remaining: 5 });
    await member.delete('/api/v1/items/SPR-3').expect(204);
    expect(await latest(first.id)).toEqual({ date: today, scope: 8, remaining: 3 });

    const closed = await member
      .post(`${url}/sprints/${first.id}/close`)
      .send({ moveToSprintId: second.id })
      .expect(200);

    expect(closed.body).toMatchObject({ state: 'CLOSED', completedPoints: 5 });
    expect((await getItem(member, 'SPR-1')).sprintId).toBe(first.id);
    expect((await getItem(member, 'SPR-2')).sprintId).toBe(second.id);
    await change('SPR-2', { sprintId: first.id }).expect(400);
    const velocity = await member.get(`${url}/velocity`).expect(200);
    expect(velocity.body).toMatchObject([{ name: 'Sprint 1', committedPoints: 8 }]);
  });

  it('keeps epics and sub-items out of sprints', async () => {
    const sprint = await createSprint('Sprint 3');
    await member.post(`${url}/items`).send({ title: 'Epic', type: 'EPIC' }).expect(201);
    await member.post(`${url}/items`).send({ title: 'Sub', parentKey: 'SPR-1' }).expect(201);

    await change('SPR-4', { sprintId: sprint.id }).expect(400);
    await change('SPR-5', { sprintId: sprint.id }).expect(400);

    await change('SPR-2', { sprintId: sprint.id }).expect(200);
    await change('SPR-2', { type: 'EPIC' }).expect(200);
    expect((await getItem(member, 'SPR-2')).sprintId).toBeNull();
  });
});
