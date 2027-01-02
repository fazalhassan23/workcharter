import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { coalesce } from './coalesce.js';

describe('coalesce', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('sends the first at once and a burst as one more, a window later', () => {
    const send = vi.fn<(key: string) => void>();
    const ask = coalesce(send, 1000);

    for (let i = 0; i < 50; i++) ask('WEB');
    expect(send).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1000);
    expect(send).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(10_000);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('keeps keys apart and starts afresh after a quiet window', () => {
    const send = vi.fn<(key: string) => void>();
    const ask = coalesce(send, 1000);

    ask('WEB');
    ask('APP');
    vi.advanceTimersByTime(1000);
    ask('WEB');

    expect(send.mock.calls).toEqual([['WEB'], ['APP'], ['WEB']]);
  });
});
