import { describe, expect, it } from 'vitest';
import { typeName } from './labels.js';

describe('the name of an item type', () => {
  it('is given for built-in types and kept for added ones', () => {
    expect(typeName('BUG')).toBe('Bug');
    expect(typeName('Campaign')).toBe('Campaign');
    expect(typeName('constructor')).toBe('constructor');
  });
});
