import { describe, expect, it } from 'vitest';
import { burndown } from './burndown.js';

const at = (itemId: string, day: string, scope: number, remaining: number) => ({
  itemId,
  scope,
  remaining,
  createdAt: new Date(`${day}T12:00:00Z`),
});

describe('burndown', () => {
  it('carries each item forward and shows scope added later', () => {
    const days = burndown(
      [at('a', '2027-01-04', 5, 5), at('a', '2027-01-05', 5, 0), at('b', '2027-01-06', 3, 3)],
      '2027-01-04',
      '2027-01-07',
    );

    expect(days.map((day) => [day.scope, day.remaining])).toEqual([
      [5, 5],
      [5, 0],
      [8, 3],
      [8, 3],
    ]);
  });

  it('counts work from before the first day on that day', () => {
    const [first] = burndown([at('a', '2027-01-01', 2, 2)], '2027-01-04', '2027-01-04');

    expect(first).toEqual({ date: '2027-01-04', scope: 2, remaining: 2 });
  });

  it('shows the first day of a sprint that starts ahead of UTC', () => {
    const days = burndown([at('a', '2027-01-03', 2, 2)], '2027-01-04', '2027-01-03');

    expect(days).toEqual([{ date: '2027-01-04', scope: 2, remaining: 2 }]);
  });
});
