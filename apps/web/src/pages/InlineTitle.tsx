import type { ItemSummary } from '@workcharter/shared';
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { ItemLink } from '../components/ItemLink.js';
import { input, quiet, reveal } from '../components/styles.js';
import { t } from '../i18n.js';

interface Props {
  item: ItemSummary;
  canEdit: boolean;
  onRename: (title: string) => void;
}

/** The title as a link, with renaming in place: Enter or leaving saves, Escape does not. */
export function InlineTitle({ item, canEdit, onRename }: Props) {
  const [editing, setEditing] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  const rename = useRef<HTMLButtonElement>(null);
  // set when a key ends the renaming, as the field it came from is about to be removed
  const returning = useRef(false);

  useEffect(() => {
    if (editing) field.current?.select();
    else if (returning.current) rename.current?.focus();
    returning.current = false;
  }, [editing]);

  function finish(save: boolean) {
    const title = field.current?.value.trim();
    if (save && title && title !== item.title) onRename(title);
    setEditing(false);
  }

  function keys(event: KeyboardEvent) {
    if (event.key !== 'Enter' && event.key !== 'Escape') return;
    // in the panel, Escape would otherwise close the whole panel
    event.preventDefault();
    returning.current = true;
    finish(event.key === 'Enter');
  }

  if (editing) {
    return (
      <input
        ref={field}
        aria-label={t('list.titleOf', { key: item.key })}
        className={`${input} py-1!`}
        defaultValue={item.title}
        maxLength={255}
        onBlur={() => finish(true)}
        onKeyDown={keys}
      />
    );
  }

  return (
    <>
      <ItemLink itemKey={item.key} className="rounded font-medium hover:underline">
        {item.title}
      </ItemLink>
      {canEdit && (
        <button
          ref={rename}
          type="button"
          className={`${quiet} ${reveal} ml-1 py-0! text-muted`}
          aria-label={t('list.rename', { key: item.key })}
          onClick={() => setEditing(true)}
        >
          ✎
        </button>
      )}
    </>
  );
}
