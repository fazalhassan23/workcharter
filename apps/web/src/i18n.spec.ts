import ts from 'typescript';
import { expect, it } from 'vitest';
import { t } from './i18n.js';

const sources = import.meta.glob<string>(['./**/*.tsx', '!./**/*.spec.tsx', '!./test/**'], {
  eager: true,
  query: '?raw',
  import: 'default',
});

/** Attributes whose value a person reads or hears. */
const SPOKEN = /^(aria-label|alt|title|placeholder|label|hint|intro|action|submitLabel|page)$/;

/** Words written straight into a component rather than taken from `locales/`. */
function hardCoded(path: string, source: string): string[] {
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
  const found: string[] = [];

  function visit(node: ts.Node): void {
    if (ts.isJsxText(node) && /\p{L}{2}/u.test(node.text)) {
      found.push(`${path}: ${node.text.trim()}`);
    }
    if (
      ts.isJsxAttribute(node) &&
      SPOKEN.test(node.name.getText(file)) &&
      node.initializer &&
      ts.isStringLiteral(node.initializer) &&
      /\p{L}/u.test(node.initializer.text)
    ) {
      found.push(`${path}: ${node.initializer.text}`);
    }
    ts.forEachChild(node, visit);
  }

  visit(file);
  return found;
}

it('has no words written straight into a component', () => {
  const found = Object.entries(sources).flatMap(([path, source]) => hardCoded(path, source));

  expect(found).toEqual([]);
});

it('counts in the singular and plural', () => {
  expect([t('common.points', { count: 1 }), t('common.points', { count: 3 })]).toEqual([
    '1 point',
    '3 points',
  ]);
});
