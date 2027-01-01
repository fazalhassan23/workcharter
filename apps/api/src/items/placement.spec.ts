import { describe, expect, it } from 'vitest';
import { placementProblem } from './placement.js';

const task = { type: 'TASK', hasChildren: false } as const;
const epic = { type: 'EPIC', isSubItem: false } as const;
const story = { type: 'STORY', isSubItem: false } as const;

describe('where an item can go', () => {
  it('allows items in an epic and sub-items under them', () => {
    expect(placementProblem(task, null)).toBeNull();
    expect(placementProblem(task, epic)).toBeNull();
    expect(placementProblem(task, story)).toBeNull();
    expect(placementProblem({ ...task, hasChildren: true }, epic)).toBeNull();
  });

  it('stops at one level of sub-items', () => {
    expect(placementProblem(task, { type: 'TASK', isSubItem: true })).not.toBeNull();
    expect(placementProblem({ ...task, hasChildren: true }, story)).not.toBeNull();
  });

  it('keeps epics at the top', () => {
    expect(placementProblem({ type: 'EPIC', hasChildren: false }, epic)).not.toBeNull();
  });
});
