import { describe, expect, it } from 'vitest';
import { mentionedIn } from './mentions.js';

const people = [
  { id: 'ann', name: 'Ann' },
  { id: 'lee', name: 'Ann Lee' },
  { id: 'bo', name: 'Bo (ops)' },
];

describe('mentionedIn', () => {
  it('prefers the longest name that fits', () => {
    expect(mentionedIn('Ask @Ann Lee today', people)).toEqual(['lee']);
    expect(mentionedIn('Ask @ann, then @Ann Lee.', people)).toEqual(['lee', 'ann']);
  });

  it('ignores addresses and longer words', () => {
    expect(mentionedIn('mail bob@ann or @Annie', people)).toEqual([]);
  });

  it('copes with punctuation in a name', () => {
    expect(mentionedIn('@Bo (ops) please', people)).toEqual(['bo']);
  });
});
