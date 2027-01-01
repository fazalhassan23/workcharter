import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { attachmentSchema, commentSchema } from '@workcharter/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startApp, type TestApp } from './app.js';
import { account, createSpace, type Session, setUp } from './session.js';

let server: TestApp;
let folder: string;
let admin: Session;
let member: Session;
let guest: Session;
let stranger: Session;

const ITEM = '/api/v1/items/WEB-1';

const upload = (session: Session, name: string, content: Buffer) =>
  session
    .post(`${ITEM}/attachments?name=${encodeURIComponent(name)}`)
    .set('Content-Type', 'application/octet-stream')
    .send(content);

beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'workcharter-'));
  process.env.DATA_DIR = folder;
  process.env.ATTACHMENT_LIMIT_MB = '1';
  server = await startApp();
  admin = await setUp(server);
  member = (await account(server, admin, 'Mia')).session;
  const invited = await account(server, admin, 'Gus', 'GUEST');
  guest = invited.session;
  stranger = (await account(server, admin, 'Sid', 'GUEST')).session;

  const spaceId = await createSpace(admin, 'Marketing');
  await admin
    .post('/api/v1/projects')
    .send({ spaceId, name: 'Website', key: 'WEB', template: 'SIMPLE', visibility: 'ORGANISATION' })
    .expect(201);
  await admin
    .put(`/api/v1/projects/WEB/members/${invited.id}`)
    .send({ role: 'MEMBER' })
    .expect(204);
  await admin.post('/api/v1/projects/WEB/items').send({ title: 'Write the copy' }).expect(201);
});

afterAll(async () => {
  await server.stop();
  await rm(folder, { recursive: true, force: true });
});

describe('comments', () => {
  it('lets a guest comment where invited, and only authors change what they wrote', async () => {
    const added = await guest.post(`${ITEM}/comments`).send({ body: 'Looks good' }).expect(201);
    const { id } = commentSchema.parse(added.body);

    await member.patch(`${ITEM}/comments/${id}`).send({ body: 'Rewritten' }).expect(403);
    await member.delete(`${ITEM}/comments/${id}`).expect(403);

    const edited = await guest.patch(`${ITEM}/comments/${id}`).send({ body: 'Great' }).expect(200);
    expect(commentSchema.parse(edited.body).editedAt).not.toBeNull();

    await guest.delete(`${ITEM}/comments/${id}`).expect(204);
    const list = await member.get(`${ITEM}/comments`).expect(200);
    expect(list.body).toEqual([]);
  });

  it('hides the item from people outside the project', async () => {
    await stranger.get(`${ITEM}/comments`).expect(404);
    await stranger.post(`${ITEM}/comments`).send({ body: 'Hello' }).expect(404);
  });
});

describe('attachments', () => {
  it('stores a file and hands it back only as a download', async () => {
    const added = await upload(member, 'notes.html', Buffer.from('<script></script>')).expect(201);
    const { id, size } = attachmentSchema.parse(added.body);
    expect(size).toBe(17);

    const file = await guest.get(`${ITEM}/attachments/${id}`).expect(200);
    expect(file.headers['content-type']).toBe('application/octet-stream');
    expect(file.headers['content-disposition']).toBe('attachment; filename=notes.html');
    expect(String(file.body)).toBe('<script></script>');

    await stranger.get(`${ITEM}/attachments/${id}`).expect(404);
    await guest.delete(`${ITEM}/attachments/${id}`).expect(403);
    await member.delete(`${ITEM}/attachments/${id}`).expect(204);
    await member.get(`${ITEM}/attachments/${id}`).expect(404);
    expect(await readdir(join(folder, 'attachments'))).toEqual([]);
  });

  it('refuses guests, oversized files and anything a plain form could send', async () => {
    await upload(guest, 'a.txt', Buffer.from('x')).expect(403);
    await upload(member, 'big.bin', Buffer.alloc(1024 * 1024 + 1)).expect(413);
    await member.post(`${ITEM}/attachments?name=a.txt`).type('text/plain').send('x').expect(415);

    expect(await readdir(join(folder, 'attachments'))).toEqual([]);
    const list = await member.get(`${ITEM}/attachments`).expect(200);
    expect(list.body).toEqual([]);
  });
});
