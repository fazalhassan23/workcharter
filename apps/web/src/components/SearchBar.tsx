import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useSearch } from '../api/search.js';
import { ItemLink } from './ItemLink.js';
import { usePanelState } from './panel.js';
import { ErrorMessage } from './ErrorMessage.js';
import { input, secondaryButton } from './styles.js';
import { type Command, useCommands } from './useCommands.js';
import { t } from '../i18n.js';

/** Finds any item and runs commands from anywhere: the button, or Ctrl+K (⌘K on a Mac). */
export function SearchBar() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const results = useSearch(query.trim());
  const navigate = useNavigate();
  const panel = usePanelState();
  const found = query.trim().length >= 2 ? (results.data ?? []) : [];
  const commands = useCommands(query);

  function close() {
    dialog.current?.close();
    setQuery('');
  }

  useEffect(() => {
    function shortcut(event: globalThis.KeyboardEvent) {
      if (event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        if (!dialog.current?.open) dialog.current?.showModal();
      }
    }
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, []);

  function run(command: Command) {
    close();
    command.run();
  }

  /** Up and down move between the field and what it found. */
  function step(event: KeyboardEvent) {
    const by = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    const stops = [
      ...(dialog.current?.querySelectorAll<HTMLElement>('input, ul a, ul button') ?? []),
    ];
    const at = stops.findIndex((stop) => stop === document.activeElement);
    if (!by || at < 0) return;
    event.preventDefault();
    stops.at((at + by) % stops.length)?.focus();
  }

  /** Enter goes straight to the best match: a command, or else an item. */
  function submit(event: FormEvent) {
    event.preventDefault();
    const [command] = commands;
    if (command) {
      run(command);
      return;
    }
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
        {t('search.button')}
      </button>
      <dialog
        ref={dialog}
        aria-label={t('search.label')}
        className="mx-auto mt-24 w-full max-w-lg rounded-lg border border-line bg-surface p-4 text-ink shadow-xl backdrop:bg-black/30"
        onClose={() => setQuery('')}
        onKeyDown={step}
      >
        <form onSubmit={submit} className="flex gap-2">
          <input
            type="search"
            className={input}
            aria-label={t('search.button')}
            placeholder={t('search.placeholder')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            maxLength={100}
          />
          <button type="button" className={secondaryButton} onClick={close}>
            {t('common.close')}
          </button>
        </form>
        <ErrorMessage error={results.error} />
        <ul className="mt-2 max-h-80 overflow-y-auto">
          {commands.map((command) => (
            <li key={command.name}>
              <button
                type="button"
                className="block w-full rounded px-2 py-1 text-left hover:bg-hover"
                onClick={() => run(command)}
              >
                {command.name}
              </button>
            </li>
          ))}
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
          {query.trim().length >= 2 &&
            results.data?.length === 0 &&
            commands.length === 0 &&
            t('search.nothing')}
        </output>
      </dialog>
    </>
  );
}
