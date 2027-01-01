import { describe, expect, it } from 'vitest';
import { readCsv, writeCsv } from './csv.js';

describe('CSV', () => {
  it('stops a cell from running as a formula, and reads it back unchanged', () => {
    const text = writeCsv(['Title'], [['=1+1'], ['Say "hi", then\nleave']]);

    expect(text).toContain("'=1+1");
    expect(readCsv(text)).toEqual({
      header: ['Title'],
      rows: [['=1+1'], ['Say "hi", then\nleave']],
    });
  });
});
