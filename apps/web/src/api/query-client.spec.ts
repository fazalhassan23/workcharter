import { describe, expect, it } from 'vitest';
import { ApiError } from './client.js';
import { createQueryClient } from './query-client.js';

const failWith = (status: number) => () => Promise.reject(new ApiError(status, 'No'));

describe('createQueryClient', () => {
  it('forgets the signed-in user and their data when the session has run out', async () => {
    const client = createQueryClient();
    client.setQueryData(['me'], { name: 'Ada' });
    client.setQueryData(['projects'], ['Website']);

    await client.query({ queryKey: ['spaces'], queryFn: failWith(404) }).catch(() => undefined);
    expect(client.getQueryData(['me'])).toEqual({ name: 'Ada' });

    await client.query({ queryKey: ['users'], queryFn: failWith(401) }).catch(() => undefined);
    expect(client.getQueryData(['me'])).toBeNull();
    expect(client.getQueryData(['projects'])).toBeUndefined();
  });
});
