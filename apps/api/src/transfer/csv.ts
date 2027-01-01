import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';

/** Spreadsheets run a cell starting with one of these as a formula. */
const FORMULA = /^[=+\-@\t\r]/;

export function writeCsv(header: string[], rows: string[][]): string {
  const safe = rows.map((row) => row.map((cell) => (FORMULA.test(cell) ? `'${cell}` : cell)));
  return stringify([header, ...safe]);
}

/** The header and rows of a file, undoing the guard that `writeCsv` adds. */
export function readCsv(text: string): { header: string[]; rows: string[][] } {
  const records: string[][] = parse(text, {
    bom: true,
    skip_empty_lines: true,
    relax_column_count: true,
  });
  const [header = [], ...rows] = records.map((row) =>
    row.map((cell) => (cell.startsWith("'") && FORMULA.test(cell.slice(1)) ? cell.slice(1) : cell)),
  );
  return { header, rows };
}
