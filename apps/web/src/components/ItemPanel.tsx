import { useEffect, useRef } from 'react';
import { type Location, Link, Route, Routes, useLocation, useNavigate } from 'react-router';
import { ItemPage } from '../pages/ItemPage.js';
import { secondaryButton } from './styles.js';

/** An item opened over the page it was chosen from. Escape or Close goes back to that page. */
export function ItemPanel({ background }: { background: Location }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  function close() {
    if (holdsUnsaved(dialog.current) && !window.confirm('Discard what you have typed?')) return;
    dialog.current?.close();
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Item"
      className="my-0 mr-0 ml-auto h-dvh max-h-none w-full max-w-2xl overflow-y-auto border-l border-line bg-canvas px-4 pb-8 text-ink shadow-2xl backdrop:bg-black/40 md:px-6"
      onCancel={(event) => {
        // a file chooser that is dismissed sends the same event up from its input
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        close();
      }}
      onClose={() => void navigate(`${background.pathname}${background.search}`)}
    >
      <div className="sticky top-0 z-10 -mx-4 mb-4 flex justify-end gap-2 border-b border-line bg-canvas px-4 py-2 md:-mx-6 md:px-6">
        {/* without the panel's state, the same address is the item's own page */}
        <Link to={pathname} replace className={secondaryButton}>
          Open full page
        </Link>
        <button type="button" className={secondaryButton} onClick={close}>
          Close
        </button>
      </div>
      <Routes>
        <Route path="/items/:itemKey" element={<ItemPage />} />
      </Routes>
    </dialog>
  );
}

/** Whether a title, description or comment was changed and not yet saved. */
function holdsUnsaved(panel: HTMLElement | null) {
  const fields = panel?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    'textarea, input[name="title"]',
  );
  return [...(fields ?? [])].some((field) => field.value !== field.defaultValue);
}
