import type { ItemSummary, Project } from '@workcharter/shared';
import { describe, expect, it } from 'vitest';
import { applyView, groupBy, keyBefore, properties } from './view.js';

const item = (key: string, changes: Partial<ItemSummary> = {}): ItemSummary => ({
  key,
  title: key,
  type: 'TASK',
  statusId: 's1',
  priority: 'MEDIUM',
  assignees: [],
  startDate: null,
  dueDate: null,
  labels: [],
  points: null,
  sprintId: null,
  custom: {},
  parent: null,
  children: { done: 0, total: 0 },
  ...changes,
});

const project: Project = {
  key: 'WEB',
  name: 'Website',
  visibility: 'ORGANISATION',
  template: 'SIMPLE',
  space: { id: '1', name: 'Marketing' },
  statuses: [{ id: 's1', name: 'To do', category: 'TODO' }],
  fields: [{ id: 'f1', name: 'Cost', type: 'NUMBER', options: [] }],
  canEdit: true,
  canManage: true,
};

const items = [
  item('WEB-1', { priority: 'HIGH', custom: { f1: 20 }, labels: ['a', 'b'] }),
  item('WEB-2', { priority: 'LOW', custom: { f1: 3 } }),
  item('WEB-3', { type: 'BUG' }),
];

const all = properties(project, items);
const keys = (query: string) =>
  applyView(items, all, new URLSearchParams(query)).map(({ key }) => key);

describe('views', () => {
  it('filters by any property, and by several at once', () => {
    expect(keys('type=BUG')).toEqual(['WEB-3']);
    expect(keys('label=a&priority=HIGH')).toEqual(['WEB-1']);
    expect(keys('field-f1=2')).toEqual(['WEB-1']);
    expect(keys('q=web-2')).toEqual(['WEB-2']);
  });

  it('sorts numbers as numbers and choices in their own order', () => {
    expect(keys('sort=field-f1')).toEqual(['WEB-2', 'WEB-1', 'WEB-3']);
    expect(keys('sort=priority')).toEqual(['WEB-2', 'WEB-3', 'WEB-1']);
  });

  it('groups, showing an item under each of its values', () => {
    const label = all.find((property) => property.id === 'label');
    const groups = label ? groupBy(items, label) : [];

    expect(groups.map((group) => [group.label, group.items.length])).toEqual([
      ['a', 1],
      ['b', 1],
      ['No label', 2],
    ]);
  });

  it('describes a place as the item to come after', () => {
    expect(keyBefore(items, 'WEB-3', 'WEB-1')).toBeNull();
    expect(keyBefore(items, 'WEB-1', 'WEB-3')).toBe('WEB-2');
  });
});
