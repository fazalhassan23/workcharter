import { apiErrorSchema, fieldSchema, itemEventSchema, statusSchema } from '@workcharter/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { startApp, type TestApp } from './app.js';
import { account, createSpace, getItem, getProject, type Session, setUp } from './session.js';

describe('custom fields, statuses and workflow', () => {
  let server: TestApp;
  let lead: Session;
  let member: Session;
  let memberId: string;
  let spaceId: string;

  /** A new Simple project with one item, and its statuses by name. */
  async function project(key: string) {
    await lead
      .post('/api/v1/projects')
      .send({ spaceId, name: key, key, template: 'SIMPLE', visibility: 'ORGANISATION' })
      .expect(201);
    await lead.post(`/api/v1/projects/${key}/items`).send({ title: 'Item' }).expect(201);
    return statusIds(key);
  }

  async function statusIds(key: string) {
    const { statuses } = await getProject(lead, key);
    return Object.fromEntries(statuses.map((status) => [status.name, status.id]));
  }

  async function addField(key: string, body: object) {
    const response = await lead.post(`/api/v1/projects/${key}/fields`).send(body).expect(201);
    return fieldSchema.parse(response.body);
  }

  const change = (itemKey: string, body: object) =>
    member.patch(`/api/v1/items/${itemKey}`).send(body);

  beforeAll(async () => {
    server = await startApp();
    const admin = await setUp(server);
    lead = (await account(server, admin, 'Lena')).session;
    ({ id: memberId, session: member } = await account(server, admin, 'Mo'));
    spaceId = await createSpace(lead, 'Product');
  });

  afterAll(async () => {
    await server?.stop();
  });

  it('leaves the workflow and fields to leads and admins', async () => {
    const status = await project('OWN');

    await member
      .post('/api/v1/projects/OWN/statuses')
      .send({ name: 'Blocked', category: 'TODO' })
      .expect(403);
    await member
      .put('/api/v1/projects/OWN/workflow')
      .send({ restrictMoves: true, transitions: [] })
      .expect(403);
    await member
      .post('/api/v1/projects/OWN/fields')
      .send({ name: 'Cost', type: 'NUMBER' })
      .expect(403);
    await member.delete(`/api/v1/projects/OWN/statuses/${status.Done}`).expect(403);
  });

  it('allows any move until moves are restricted', async () => {
    const status = await project('MOVE');
    await change('MOVE-1', { statusId: status.Done }).expect(200);

    await lead
      .put('/api/v1/projects/MOVE/workflow')
      .send({
        restrictMoves: true,
        transitions: [{ fromId: status.Done, toId: status['In progress'], required: [] }],
      })
      .expect(200);

    const refused = await change('MOVE-1', { statusId: status['To do'] }).expect(400);
    expect(apiErrorSchema.parse(refused.body).message).toBe('Items cannot move from Done to To do');
    await change('MOVE-1', { statusId: status['In progress'] }).expect(200);
  });

  it('holds a move back until what it requires is filled in', async () => {
    const status = await project('NEED');
    const cost = await addField('NEED', { name: 'Cost', type: 'NUMBER' });
    await lead
      .put('/api/v1/projects/NEED/workflow')
      .send({
        restrictMoves: false,
        transitions: [
          { fromId: status['To do'], toId: status.Done, required: ['ASSIGNEE', cost.id] },
        ],
      })
      .expect(200);

    const refused = await change('NEED-1', { statusId: status.Done }).expect(400);
    expect(apiErrorSchema.parse(refused.body).message).toBe(
      'Fill in Assignee, Cost before moving to Done',
    );

    await change('NEED-1', {
      statusId: status.Done,
      assigneeIds: [memberId],
      custom: { [cost.id]: 0 },
    }).expect(200);
  });

  it('checks each custom value against its field', async () => {
    await project('VAL');
    const size = await addField('VAL', { name: 'Size', type: 'SELECT', options: ['S', 'L'] });
    const link = await addField('VAL', { name: 'Link', type: 'URL' });
    const owner = await addField('VAL', { name: 'Owner', type: 'PERSON' });

    await change('VAL-1', { custom: { [size.id]: 'XL' } }).expect(400);
    await change('VAL-1', { custom: { [link.id]: 'javascript:alert(1)' } }).expect(400);
    await change('VAL-1', {
      custom: { [size.id]: 'L', [link.id]: 'https://example.com', [owner.id]: memberId },
    }).expect(200);

    const item = await getItem(member, 'VAL-1');
    expect(item.custom).toEqual({
      [size.id]: 'L',
      [link.id]: 'https://example.com',
      [owner.id]: memberId,
    });
    expect(item.fieldPeople).toEqual([{ id: memberId, name: 'Mo' }]);
    const history = await member.get('/api/v1/items/VAL-1/history').expect(200);
    expect(z.array(itemEventSchema).parse(history.body)).toContainEqual(
      expect.objectContaining({ field: 'Owner', oldValue: null, newValue: 'Mo' }),
    );
  });

  it('keeps an option that is in use, and removes values with their field', async () => {
    await project('OPT');
    const tags = await addField('OPT', { name: 'Tags', type: 'MULTI_SELECT', options: ['a', 'b'] });
    await change('OPT-1', { custom: { [tags.id]: ['a'] } }).expect(200);
    const url = `/api/v1/projects/OPT/fields/${tags.id}`;

    await lead
      .patch(url)
      .send({ options: ['b'] })
      .expect(400);
    await lead
      .patch(url)
      .send({ options: ['a'] })
      .expect(200);
    await lead.delete(url).expect(204);

    expect((await getItem(member, 'OPT-1')).custom).toEqual({});
  });

  it('asks where items should go before deleting their status', async () => {
    const status = await project('GONE');
    const url = `/api/v1/projects/GONE/statuses/${status['To do']}`;

    await lead.delete(url).expect(400);
    await lead.delete(`${url}?replacementId=${status.Done}`).expect(204);

    expect((await getItem(member, 'GONE-1')).statusId).toBe(status.Done);
    expect(Object.keys(await statusIds('GONE'))).toEqual(['In progress', 'Done']);
  });

  it('adds, renames and reorders statuses', async () => {
    const status = await project('ORD');
    const created = await lead
      .post('/api/v1/projects/ORD/statuses')
      .send({ name: 'Blocked', category: 'IN_PROGRESS' })
      .expect(201);
    const { id } = statusSchema.parse(created.body);

    await lead
      .patch(`/api/v1/projects/ORD/statuses/${id}`)
      .send({ name: 'Waiting', position: 1 })
      .expect(200);
    await lead
      .patch(`/api/v1/projects/ORD/statuses/${status.Done}`)
      .send({ name: 'Waiting' })
      .expect(409);

    expect(Object.keys(await statusIds('ORD'))).toEqual([
      'To do',
      'Waiting',
      'In progress',
      'Done',
    ]);
  });
});
