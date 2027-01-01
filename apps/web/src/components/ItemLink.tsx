import type { ComponentProps } from 'react';
import { Link } from 'react-router';
import { usePanelState } from './panel.js';

type Props = Omit<ComponentProps<typeof Link>, 'to' | 'state'> & { itemKey: string };

/** A link to an item that opens it beside the page the person is on. */
export function ItemLink({ itemKey, ...props }: Props) {
  const state = usePanelState();
  return <Link to={`/items/${itemKey}`} state={state} {...props} />;
}
