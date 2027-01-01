import { describe, expect, it } from 'vitest';
import { loadEnv } from './env.js';

const DATABASE_URL = 'postgresql://user:secret@localhost:5432/workcharter';

describe('loadEnv', () => {
  it('fills in defaults', () => {
    expect(loadEnv({ DATABASE_URL })).toMatchObject({ PORT: 8080, APP_VERSION: 'dev' });
  });

  it('refuses to start without a database URL', () => {
    expect(() => loadEnv({})).toThrow(/DATABASE_URL/);
  });
});
