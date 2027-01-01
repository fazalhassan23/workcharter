import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startApp, type TestApp } from './app.js';

describe('GET /api/v1/health', () => {
  let server: TestApp;

  beforeAll(async () => {
    server = await startApp();
  });

  afterAll(async () => {
    await server?.stop();
  });

  it('reports the database as up', async () => {
    const response = await request(server.app.getHttpServer()).get('/api/v1/health').expect(200);

    expect(response.body).toMatchObject({ status: 'ok', database: 'up' });
  });

  it('answers 503 once the database is gone', async () => {
    await server.postgres.stop();

    const response = await request(server.app.getHttpServer()).get('/api/v1/health').expect(503);

    expect(response.body).toMatchObject({ status: 'degraded', database: 'down' });
  });
});
