import { describe, expect, it } from 'vitest';
import { healthSchema } from './health.js';

describe('healthSchema', () => {
  it('accepts a healthy response', () => {
    const health = { status: 'ok', database: 'up', version: '0.1.0' };

    expect(healthSchema.parse(health)).toEqual(health);
  });

  it('rejects an unknown status', () => {
    const health = { status: 'fine', database: 'up', version: '0.1.0' };

    expect(healthSchema.safeParse(health).success).toBe(false);
  });
});
