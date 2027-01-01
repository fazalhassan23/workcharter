import { LIVE_PATH, itemSummarySchema, savedViewSchema } from '@workcharter/shared';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { startApp, type TestApp } from './app.js';
import { account, createSpace, getProject, type Session, setUp } from './session.js';

describe('order, saved views and live updates', () => {
  let server: TestApp;
  let address: string;
  let lead: Session;
  let member: Session;
  const sockets: Socket[] = [];

  async function order(projectKey: string) {
    const response = await member.get(`/api/v1/projects/${projectKey}/items`).expect(200);
    return z
      .array(itemSummarySchema)
      .parse(response.body)
      .map((item) => item.title);
  }

  /** A browser's live connection, signed in as one person. */
  async function connect(email: string) {
    const login = await request(server.app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password: 'a much better password' })
      .expect(200);
    const socket = io(address, {
      path: LIVE_PATH,
      transports: ['websocket'],
      extraHeaders: { cookie: login.headers['set-cookie']?.[0]?.split(';')[0] ?? '' },
    });
    sockets.push(socket);
    return socket;
  }

  beforeAll(async () => {
    server = await startApp();
    await server.app.listen(0);
    address = await server.app.getUrl();
    const admin = await setUp(server);
    lead = (await account(server, admin, 'Lena')).session;
    member = (await account(server, admin, 'Mo')).session;
    const spaceId = await createSpace(lead, 'Product');
    for (const [key, visibility] of [
      ['ORD', 'ORGANISATION'],
      ['SEC', 'PRIVATE'],
    ]) {
      await lead
        .post('/api/v1/projects')
        .send({ spaceId, name: key, key, visibility, template: 'SIMPLE' })
        .expect(201);
    }
    for (const title of ['a', 'b', 'c']) {
      await lead.post('/api/v1/projects/ORD/items').send({ title }).expect(201);
    }
  });

  afterAll(async () => {
    for (const socket of sockets) socket.close();
    await server?.stop();
  });

  it('keeps the order people put items in', async () => {
    await member.post('/api/v1/items/ORD-3/move').send({ afterKey: null }).expect(204);
    expect(await order('ORD')).toEqual(['c', 'a', 'b']);

    await member.post('/api/v1/items/ORD-3/move').send({ afterKey: 'ORD-1' }).expect(204);
    expect(await order('ORD')).toEqual(['a', 'c', 'b']);
  });

  it('leaves an item where it was when the workflow refuses the move', async () => {
    const { statuses } = await getProject(lead, 'ORD');
    await lead
      .put('/api/v1/projects/ORD/workflow')
      .send({ restrictMoves: true, transitions: [] })
      .expect(200);

    await member
      .post('/api/v1/items/ORD-2/move')
      .send({ statusId: statuses[2]?.id, afterKey: null })
      .expect(400);

    expect(await order('ORD')).toEqual(['a', 'c', 'b']);
  });

  it('keeps private views to their owner and shares the rest', async () => {
    const save = (name: string, shared: boolean) =>
      lead.post('/api/v1/projects/ORD/views').send({ name, shared, query: 'type=BUG' }).expect(201);
    await save('Mine', false);
    const shared = savedViewSchema.parse((await save('Ours', true)).body);

    const seen = await member.get('/api/v1/projects/ORD/views').expect(200);

    expect(z.array(savedViewSchema).parse(seen.body)).toEqual([{ ...shared, canDelete: false }]);
    await member.delete(`/api/v1/projects/ORD/views/${shared.id}`).expect(403);
    await lead.delete(`/api/v1/projects/ORD/views/${shared.id}`).expect(204);
  });

  it('tells only people who may see a project that it changed', async () => {
    const socket = await connect('mo@example.com');
    expect(await socket.emitWithAck('watch', 'SEC')).toBe(false);
    expect(await socket.emitWithAck('watch', 'ORD')).toBe(true);
    const changed = new Promise<void>((resolve) => socket.once('changed', () => resolve()));

    await lead.patch('/api/v1/items/ORD-1').send({ title: 'A' }).expect(200);

    await expect(changed).resolves.toBeUndefined();
  });
});
