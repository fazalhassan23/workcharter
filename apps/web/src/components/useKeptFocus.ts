import type { ItemSummary } from '@workcharter/shared';
import { useEffect, useRef } from 'react';

/**
 * Moving an item can rebuild the control that was used, or leave it with nowhere further
 * to go. Call the returned function before a move, and the keyboard stays with the item.
 */
export function useKeptFocus(items: ItemSummary[]) {
  // the control in use, and where the items were when it was used
  const used = useRef<{ label: string; places: string } | null>(null);
  const places = items.map(({ key, statusId }) => `${key}:${statusId}`).join();

  useEffect(() => {
    if (!used.current || used.current.places === places) return;
    const { label } = used.current;
    used.current = null;

    const active = document.activeElement;
    const movedOn =
      active !== document.body &&
      !active?.matches(':disabled') &&
      active?.getAttribute('aria-label') !== label;
    if (movedOn) return;

    const control = [...document.querySelectorAll<HTMLElement>('[aria-label]')].find(
      (each) => each.getAttribute('aria-label') === label,
    );
    const target = control?.matches(':disabled')
      ? control.parentElement?.querySelector<HTMLElement>('button:enabled')
      : control;
    target?.focus();
  });

  return () => {
    const label = document.activeElement?.getAttribute('aria-label');
    used.current = label ? { label, places } : null;
  };
}
