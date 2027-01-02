/**
 * The date where the person is, some days from now, written the way due dates are.
 * Not taken from `toISOString`, which gives the date in London.
 */
export function day(offset = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toLocaleDateString('en-CA');
}
