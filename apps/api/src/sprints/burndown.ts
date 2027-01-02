import type { BurndownDay } from '@workcharter/shared';

interface Snapshot {
  itemId: string;
  scope: number;
  remaining: number;
  createdAt: Date;
}

/** One entry for each day, showing where the sprint stood when that day ended (UTC). */
export function burndown(snapshots: Snapshot[], first: string, last: string): BurndownDay[] {
  const days: BurndownDay[] = [];
  const latest = new Map<string, Snapshot>();
  let next = 0;
  // a sprint can start on a date that UTC has not reached yet, and still has its first day
  const end = last < first ? first : last;

  for (let day = new Date(first); day <= new Date(end); day.setUTCDate(day.getUTCDate() + 1)) {
    const date = day.toISOString().slice(0, 10);
    for (; next < snapshots.length; next++) {
      const snapshot = snapshots[next];
      if (!snapshot || snapshot.createdAt.toISOString().slice(0, 10) > date) break;
      latest.set(snapshot.itemId, snapshot);
    }
    let scope = 0;
    let remaining = 0;
    for (const snapshot of latest.values()) {
      scope += snapshot.scope;
      remaining += snapshot.remaining;
    }
    days.push({ date, scope, remaining });
  }
  return days;
}
