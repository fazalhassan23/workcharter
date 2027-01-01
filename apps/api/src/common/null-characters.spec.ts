import { describe, expect, it } from 'vitest';
import { holdsNull } from './null-characters.js';

describe('holdsNull', () => {
  it('finds the character anywhere in a body, but not the text that spells it', () => {
    expect(holdsNull({ labels: ['fine', 'not\0fine'] })).toBe(true);
    expect(holdsNull({ custom: { 'a\0': 1 } })).toBe(true);
    expect(holdsNull({ title: 'write \\u0000 about it', points: 3, done: null })).toBe(false);
  });
});
