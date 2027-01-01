import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useSearch } from '../api/search.js';
import { ItemLink } from './ItemLink.js';
import { usePanelState } from './panel.js';
import { ErrorMessage } from './ErrorMessage.js';
import { input, secondaryButton } from './styles.js';

/** Finds any item from anywhere: the button, or Ctrl+K (⌘K on a Mac). */
export function SearchBar() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const results = useSearch(query.trim());
  const navigate = useNavigate();
  const panel = usePanelState();
  const found = query.trim().length >= 2 ? (results.data ?? []) : [];

  function close() {
    dialog.current?.close();
    setQuery('');
  }

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        if (!dialog.current?.open) dialog.current?.showModal();
      }
    }
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, []);

  /** Enter goes straight to the best match. */
  function submit(event: FormEvent) {
    event.preventDefault();
    const [first] = found;
    if (!first) return;
    close();
    void navigate(`/items/${first.key}`, { state: panel });
  }

  return (
    <>
      <button
        type="button"
        className={secondaryButton}
        onClick={() => dialog.current?.showModal()}
        aria-keyshortcuts="Control+K"
      >
        Search
      </button>
      <dialog
        ref={dialog}
        aria-label="Search items"
        className="mx-auto mt-24 w-full max-w-lg rounded-lg border border-line bg-surface p-4 text-ink shadow-xl backdrop:bg-black/30"
        onClose={() => setQuery('')}
      >
        <form onSubmit={submit} className="flex gap-2">
          <input
            type="search"
            className={input}
            aria-label="Search"
            placeholder="Title, words or a key like WEB-12"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            maxLength={100}
          />
          <button type="button" className={secondaryButton} onClick={close}>
            Close
          </button>
        </form>
        <ErrorMessage error={results.error} />
        <ul className="mt-2 max-h-80 overflow-y-auto">
          {found.map((item) => (
            <li key={item.key}>
              <ItemLink
                itemKey={item.key}
                className="block rounded px-2 py-1 hover:bg-hover"
                onClick={close}
              >
                {item.title}
                <span className="block text-sm text-muted">
                  {item.key} · {item.projectName}
                </span>
              </ItemLink>
            </li>
          ))}
        </ul>
        <output className="block text-sm text-muted">
          {query.trim().length >= 2 && results.data?.length === 0 && 'Nothing found.'}
        </output>
      </dialog>
    </>
  );
}
