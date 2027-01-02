import {
  type Field,
  type ItemSummary,
  builtInTypeSchema,
  type ItemType,
  prioritySchema,
  type Project,
  type Sprint,
} from '@workcharter/shared';
import { PRIORITY_NAMES, typeName } from './labels.js';
import { t } from '../i18n.js';

/*
 * A view is the query string of the project page: layout, sort, group and one entry per
 * filter. That way a view can be bookmarked, and saving one is saving a string.
 */

export interface Choice {
  value: string;
  label: string;
}

/** One thing about an item that it can be filtered, sorted or grouped by. */
export interface Property {
  id: string;
  label: string;
  /** What the item has, as values to compare. */
  values: (item: ItemSummary) => string[];
  /** The values on offer, in their natural order. Without them, filtering is by text. */
  choices?: Choice[];
}

const choices = <T extends string>(names: Record<T, string>, options: readonly T[]) =>
  options.map((value) => ({ value, label: names[value] }));

export function properties(
  project: Project,
  items: ItemSummary[],
  sprints: Sprint[] = [],
  types: readonly ItemType[] = builtInTypeSchema.options,
): Property[] {
  const people = new Map(items.flatMap((item) => item.assignees.map((p) => [p.id, p.name])));
  const labels = [...new Set(items.flatMap((item) => item.labels))].toSorted();

  return [
    {
      id: 'q',
      label: t('properties.text'),
      values: (item) => [`${item.key} ${item.title}`],
    },
    {
      id: 'type',
      label: t('common.type'),
      values: (item) => [item.type],
      choices: types.map((value) => ({ value, label: typeName(value) })),
    },
    {
      id: 'status',
      label: t('common.status'),
      values: (item) => [item.statusId],
      choices: project.statuses.map(({ id, name }) => ({ value: id, label: name })),
    },
    {
      id: 'priority',
      label: t('common.priority'),
      values: (item) => [item.priority],
      choices: choices(PRIORITY_NAMES, prioritySchema.options),
    },
    {
      id: 'assignee',
      label: t('properties.assignee'),
      values: (item) => item.assignees.map(({ id }) => id),
      choices: [...people].map(([value, label]) => ({ value, label })),
    },
    {
      id: 'label',
      label: t('properties.label'),
      values: (item) => item.labels,
      choices: labels.map((value) => ({ value, label: value })),
    },
    {
      id: 'start',
      label: t('common.startDate'),
      values: (item) => (item.startDate ? [item.startDate] : []),
    },
    {
      id: 'due',
      label: t('common.dueDate'),
      values: (item) => (item.dueDate ? [item.dueDate] : []),
    },
    {
      id: 'sprint',
      label: t('common.sprint'),
      values: (item) => (item.sprintId ? [item.sprintId] : []),
      choices: sprints.map(({ id, name }) => ({ value: id, label: name })),
    },
    {
      id: 'points',
      label: t('properties.points'),
      values: (item) => (item.points === null ? [] : [String(item.points)]),
    },
    ...project.fields.map((field) => customProperty(field, people)),
  ];
}

function customProperty(field: Field, people: Map<string, string>): Property {
  const id = `field-${field.id}`;
  const values = (item: ItemSummary) => {
    const value = item.custom[field.id];
    if (value === undefined) return field.type === 'CHECKBOX' ? ['false'] : [];
    return Array.isArray(value) ? value : [String(value)];
  };
  const property = { id, label: field.name, values };

  if (field.type === 'CHECKBOX') {
    return {
      ...property,
      choices: [
        { value: 'true', label: t('properties.yes') },
        { value: 'false', label: t('properties.no') },
      ],
    };
  }
  if (field.type === 'SELECT' || field.type === 'MULTI_SELECT') {
    return { ...property, choices: field.options.map((value) => ({ value, label: value })) };
  }
  if (field.type === 'PERSON') {
    return { ...property, choices: [...people].map(([value, label]) => ({ value, label })) };
  }
  return property;
}

function matches(property: Property, item: ItemSummary, wanted: string): boolean {
  const values = property.values(item);
  if (property.choices) return values.includes(wanted);
  return values.some((value) => value.toLowerCase().includes(wanted.toLowerCase()));
}

/** Where an item stands when sorted: by choice order if there is one, else by value. */
function sortValue(property: Property, item: ItemSummary): string | undefined {
  const [first] = property.values(item);
  if (first === undefined || !property.choices) return first;
  const index = property.choices.findIndex((choice) => choice.value === first);
  return String(index);
}

/** The items that pass every filter, sorted. Without a sort they keep the manual order. */
export function applyView(
  items: ItemSummary[],
  all: Property[],
  view: URLSearchParams,
): ItemSummary[] {
  const found = items.filter((item) =>
    all.every((property) => {
      const wanted = view.get(property.id);
      return !wanted || matches(property, item, wanted);
    }),
  );

  const by =
    view.get('sort') === 'title'
      ? { id: 'title', label: t('common.title'), values: (item: ItemSummary) => [item.title] }
      : all.find((property) => property.id === view.get('sort'));
  if (!by) return found;

  return found.toSorted((a, b) => {
    const [first, second] = [sortValue(by, a), sortValue(by, b)];
    // items without a value go last
    if (first === undefined || second === undefined) {
      return Number(first === undefined) - Number(second === undefined);
    }
    return first.localeCompare(second, undefined, { numeric: true });
  });
}

export interface Group {
  value: string;
  label: string;
  items: ItemSummary[];
}

/** An item with several values, such as two assignees, shows in each of their groups. */
export function groupBy(items: ItemSummary[], property: Property): Group[] {
  const groups = (property.choices ?? []).map(({ value, label }) => ({
    value,
    label,
    items: items.filter((item) => property.values(item).includes(value)),
  }));
  const rest = items.filter((item) => property.values(item).length === 0);
  return [
    ...groups,
    {
      value: '',
      label: t('properties.without', { property: property.label.toLowerCase() }),
      items: rest,
    },
  ].filter((group) => group.items.length > 0);
}

/*
 * Moves are described as "after which item", looked up in the whole manual order, so
 * they mean the same while filters hide some of the items.
 */

export function keyBefore(order: ItemSummary[], moving: string, target: string): string | null {
  const others = order.filter((item) => item.key !== moving);
  const index = others.findIndex((item) => item.key === target);
  return others[index - 1]?.key ?? null;
}
