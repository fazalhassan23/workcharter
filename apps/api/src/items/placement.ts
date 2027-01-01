import type { ItemType } from '@workcharter/shared';

interface Child {
  type: ItemType;
  hasChildren: boolean;
}

interface Parent {
  type: ItemType;
  isSubItem: boolean;
}

/**
 * Epics group stories, tasks and bugs, and those can each have one level of sub-items.
 * Returns why an item cannot go under a parent, or null when it can.
 */
export function placementProblem(item: Child, parent: Parent | null): string | null {
  if (!parent) return null;
  if (item.type === 'EPIC') return 'An epic cannot be inside another item';
  if (parent.type === 'EPIC') return null;
  if (parent.isSubItem) return 'A sub-item cannot have sub-items of its own';
  if (item.hasChildren) return 'Move its sub-items out first';
  return null;
}
