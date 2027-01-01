import {
  issuedPasswordSchema,
  itemEventSchema,
  itemSummarySchema,
  itemSchema,
  projectSchema,
  spaceSchema,
} from '@workcharter/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { startApp, type TestApp } from './app.js';

const PASSWORD = 'a much better password';

describe('spaces, projects and items', () => {
  let server: TestApp;
  let admin: Session;
  let lead: Session;
  let member: Session;
  let outsider: Session;
  let guest: Session;
  let memberId: string;
  let guestId: string;
  let spaceId: string;

  type Session = ReturnType<typeof browser>;

  function browser() {
    return request.agent(server.app.getHttpServer());
  }

  /** An account that has already replaced its temporary password. */
  async function account(name: string, role: string) {
    const email = `${name.toLowerCase()}@example.com`;
    const created = await admin.post('/api/v1/users').send({ name, email, role }).expect(201);
    const { user, temporaryPassword } = issuedPasswordSchema.parse(created.body);
    const session = browser();
    await session
      .post('/api/v1/auth/login')
      .send({ email, password: temporaryPassword })
      .expect(200);
    await session
      .post('/api/v1/auth/change-password')
      .send({ currentPassword: temporaryPassword, newPassword: PASSWORD })
      .expect(200);
    return { id: user.id, session };
  }

  async function createProject(key: string, visibility = 'ORGANISATION', template = 'SIMPLE') {
    const response = await lead
      .post('/api/v1/projects')
      .send({ spaceId, name: `Project ${key}`, key, visibility, template })
      .expect(201);
    return projectSchema.parse(response.body);
  }

  async function createItem(projectKey: string, body: object) {
    const response = await member
      .post(`/api/v1/projects/${projectKey}/items`)
      .send(body)
      .expect(201);
    return itemSchema.parse(response.body);
  }

  async function getItem(key: string) {
    const response = await member.get(`/api/v1/items/${key}`).expect(200);
    return itemSchema.parse(response.body);
  }

  async function listKeys(projectKey: string) {
    const response = await member.get(`/api/v1/projects/${projectKey}/items`).expect(200);
    return z
      .array(itemSummarySchema)
      .parse(response.body)
      .map((item) => item.key);
  }

  beforeAll(async () => {
    server = await startApp();
    admin = browser();
    await admin
      .post('/api/v1/setup')
      .send({
        code: server.setupCode,
        organisationName: 'Acme',
        name: 'Ada',
        email: 'ada@example.com',
        password: PASSWORD,
      })
      .expect(201);
    lead = (await account('Lena', 'MEMBER')).session;
    ({ id: memberId, session: member } = await account('Mo', 'MEMBER'));
    outsider = (await account('Olu', 'MEMBER')).session;
    ({ id: guestId, session: guest } = await account('Gus', 'GUEST'));

    const space = await lead.post('/api/v1/spaces').send({ name: 'Product' }).expect(201);
    spaceId = spaceSchema.parse(space.body).id;
  });

  afterAll(async () => {
    await server?.stop();
  });

  it('starts a project with the statuses of its template', async () => {
    const project = await createProject('SCR', 'ORGANISATION', 'SCRUM');

    expect(project.statuses.map((status) => status.name)).toEqual([
      'To do',
      'In progress',
      'In review',
      'Done',
    ]);
    expect(project).toMatchObject({ canEdit: true, canManage: true });
  });

  it('refuses a key that is taken or badly formed', async () => {
    await createProject('TAKEN');
    const body = { spaceId, name: 'Again', visibility: 'ORGANISATION', template: 'SIMPLE' };

    await lead
      .post('/api/v1/projects')
      .send({ ...body, key: 'TAKEN' })
      .expect(409);
    await lead
      .post('/api/v1/projects')
      .send({ ...body, key: 'A1' })
      .expect(400);
  });

  it('hides a private project from people outside it', async () => {
    await createProject('SEC', 'PRIVATE');
    await lead.post('/api/v1/projects/SEC/items').send({ title: 'Hidden' }).expect(201);

    await outsider.get('/api/v1/projects/SEC').expect(404);
    await outsider.get('/api/v1/projects/SEC/items').expect(404);
    await outsider.get('/api/v1/items/SEC-1').expect(404);
    await outsider.patch('/api/v1/items/SEC-1').send({ title: 'Mine' }).expect(404);
    const listed = await outsider.get('/api/v1/projects').expect(200);
    expect(
      z
        .array(projectSchema)
        .parse(listed.body)
        .map((p) => p.key),
    ).not.toContain('SEC');
    await admin.get('/api/v1/items/SEC-1').expect(200);
  });

  it('lets a guest look at projects they were added to and nothing more', async () => {
    await createProject('GST');
    await lead.post('/api/v1/projects/GST/items').send({ title: 'Look' }).expect(201);
    await guest.get('/api/v1/projects/GST').expect(404);
    expect((await guest.get('/api/v1/spaces').expect(200)).body).toEqual([]);

    await lead.put(`/api/v1/projects/GST/members/${guestId}`).send({ role: 'MEMBER' }).expect(204);

    await guest.get('/api/v1/items/GST-1').expect(200);
    await guest.post('/api/v1/projects/GST/items').send({ title: 'No' }).expect(403);
    await guest.patch('/api/v1/items/GST-1').send({ title: 'No' }).expect(403);
    await guest.delete('/api/v1/items/GST-1').expect(403);
    await guest.post('/api/v1/spaces').send({ name: 'Mine' }).expect(403);
    await lead.put(`/api/v1/projects/GST/members/${guestId}`).send({ role: 'LEAD' }).expect(400);
  });

  it('leaves project settings to leads and admins', async () => {
    await createProject('SET');

    await member.patch('/api/v1/projects/SET').send({ name: 'Mine now' }).expect(403);
    await member.put(`/api/v1/projects/SET/members/${memberId}`).send({ role: 'LEAD' }).expect(403);
    await admin.patch('/api/v1/projects/SET').send({ name: 'Renamed' }).expect(200);
  });

  it('creates an item from a title alone', async () => {
    await createProject('ONE');

    const item = await createItem('ONE', { title: 'Write the plan' });

    expect(item).toMatchObject({ key: 'ONE-1', type: 'TASK', priority: 'MEDIUM' });
    expect(item.reporter.name).toBe('Mo');
  });

  it('gives items created at the same moment different keys', async () => {
    await createProject('RACE');

    const items = await Promise.all(
      Array.from({ length: 8 }, (_, n) => createItem('RACE', { title: `Item ${n}` })),
    );

    expect(new Set(items.map((item) => item.key)).size).toBe(8);
  });

  it('shows how far along the sub-items are', async () => {
    const project = await createProject('SUB');
    const done = project.statuses.find((status) => status.category === 'DONE');
    await createItem('SUB', { title: 'Parent', type: 'STORY' });
    await createItem('SUB', { title: 'First', parentKey: 'SUB-1' });
    await createItem('SUB', { title: 'Second', parentKey: 'SUB-1' });

    await member.patch('/api/v1/items/SUB-2').send({ statusId: done?.id }).expect(200);

    const parent = await getItem('SUB-1');
    expect(parent.children).toEqual({ done: 1, total: 2 });
    expect(parent.childItems.map((child) => child.key)).toEqual(['SUB-2', 'SUB-3']);
    expect(await listKeys('SUB')).toEqual(['SUB-1']);
  });

  it('allows one level of sub-items below an epic', async () => {
    await createProject('EPI');
    await createItem('EPI', { title: 'Epic', type: 'EPIC' });
    await createItem('EPI', { title: 'Story', type: 'STORY', parentKey: 'EPI-1' });
    await createItem('EPI', { title: 'Sub-item', parentKey: 'EPI-2' });

    await member
      .post('/api/v1/projects/EPI/items')
      .send({ title: 'Too deep', parentKey: 'EPI-3' })
      .expect(400);
    await member.patch('/api/v1/items/EPI-2').send({ parentKey: 'EPI-2' }).expect(400);
    await member.patch('/api/v1/items/EPI-1').send({ type: 'TASK' }).expect(400);
    await member.patch('/api/v1/items/EPI-2').send({ type: 'EPIC' }).expect(400);
    await member
      .post('/api/v1/projects/EPI/items')
      .send({ title: 'Elsewhere', parentKey: 'ONE-1' })
      .expect(400);
    expect(await listKeys('EPI')).toEqual(['EPI-1', 'EPI-2']);
  });

  it('records who changed what', async () => {
    await createProject('LOG');
    await createItem('LOG', { title: 'Before' });

    await member
      .patch('/api/v1/items/LOG-1')
      .send({
        title: 'After',
        assigneeIds: [memberId],
        labels: ['b', 'a', 'b'],
        startDate: '2027-01-04',
        dueDate: '2027-01-08',
      })
      .expect(200);

    const response = await member.get('/api/v1/items/LOG-1/history').expect(200);
    const events = z.array(itemEventSchema).parse(response.body);
    expect(events.map((event) => [event.field, event.oldValue, event.newValue])).toEqual(
      expect.arrayContaining([
        ['title', 'Before', 'After'],
        ['assignees', '', 'Mo'],
        ['labels', '', 'a, b'],
        ['due date', null, '2027-01-08'],
        ['created', null, null],
      ]),
    );
    expect(events.every((event) => event.actor === 'Mo')).toBe(true);
  });

  it('refuses values that do not fit the project', async () => {
    const other = await createProject('OTH');
    await createProject('VAL', 'PRIVATE');
    await lead.post('/api/v1/projects/VAL/items').send({ title: 'Item' }).expect(201);
    const change = (body: object) => lead.patch('/api/v1/items/VAL-1').send(body);

    await change({ statusId: other.statuses[0]?.id }).expect(400);
    await change({ assigneeIds: [memberId] }).expect(400);
    await change({ startDate: '2027-02-01', dueDate: '2027-01-01' }).expect(400);
  });

  it('does not overwrite a description edited by someone else', async () => {
    await createProject('DOC');
    const { descriptionVersion } = await createItem('DOC', { title: 'Item' });
    const save = (description: string) =>
      member.patch('/api/v1/items/DOC-1').send({ description, descriptionVersion });

    await save('Mine').expect(200);
    const refused = await save('Theirs').expect(409);

    expect(refused.body).toMatchObject({ code: 'stale_description' });
    expect((await getItem('DOC-1')).description).toBe('Mine');
  });

  it('restores a deleted item with its sub-items and never reuses its key', async () => {
    await createProject('DEL');
    await createItem('DEL', { title: 'Parent' });
    await createItem('DEL', { title: 'Child', parentKey: 'DEL-1' });

    await member.delete('/api/v1/items/DEL-1').expect(204);

    await member.get('/api/v1/items/DEL-2').expect(404);
    await member.post('/api/v1/items/DEL-2/restore').expect(400);
    const deleted = await member.get('/api/v1/projects/DEL/deleted-items').expect(200);
    expect(deleted.body).toMatchObject([{ key: 'DEL-1' }]);
    expect((await createItem('DEL', { title: 'Next' })).key).toBe('DEL-3');

    await member.post('/api/v1/items/DEL-1/restore').expect(200);
    expect((await getItem('DEL-1')).children.total).toBe(1);
  });

  it('keeps the items of a deleted epic', async () => {
    await createProject('KEEP');
    await createItem('KEEP', { title: 'Epic', type: 'EPIC' });
    await createItem('KEEP', { title: 'Story', type: 'STORY', parentKey: 'KEEP-1' });

    await member.delete('/api/v1/items/KEEP-1').expect(204);

    expect((await getItem('KEEP-2')).parent).toBeNull();
    expect(await listKeys('KEEP')).toEqual(['KEEP-2']);
  });
});
