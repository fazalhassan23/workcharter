import { type Location, useLocation } from 'react-router';

export interface PanelState {
  /** The page that stays behind the open item. */
  background: Location;
}

export function useBackground(): Location | undefined {
  // only links in this app put anything there
  const state: PanelState | null = useLocation().state;
  return state?.background;
}

/** What to navigate with so that an item opens in the panel. */
export function usePanelState(): PanelState | undefined {
  const location = useLocation();
  const background = useBackground();
  if (background) return { background };
  // on an item's own page there is nothing to keep behind, so the link just goes there
  return location.pathname.startsWith('/items/') ? undefined : { background: location };
}
