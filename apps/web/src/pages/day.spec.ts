import { afterEach, describe, expect, it, vi } from 'vitest';
import { day } from './day.js';

describe('day', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('is the date where the person is, early in the morning east of London', () => {
    vi.stubEnv('TZ', 'Asia/Dhaka');
    // 02:00 on the 2nd in Dhaka
    vi.useFakeTimers({ now: new Date('2027-01-01T20:00:00Z') });

    expect(day()).toBe('2027-01-02');
    expect(day(13)).toBe('2027-01-15');
  });
});
