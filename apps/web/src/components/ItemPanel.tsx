import { useEffect, useRef } from 'react';
import {
  type Location,
  Link,
  Route,
  Routes,
  useBlocker,
  useLocation,
  useNavigate,
} from 'react-router';
import { ItemPage } from '../pages/ItemPage.js';
import { secondaryButton } from './styles.js';
import { t } from '../i18n.js';

/** An item opened over the page it was chosen from. Escape or Close goes back to that page. */
export function ItemPanel({ background }: { background: Location }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // set once closing has been agreed to, so that it is not asked about twice
  const closing = useRef(false);
  // search, links inside the panel and the back button all leave what was typed behind
  const blocker = useBlocker(() => !closing.current && holdsUnsaved(dialog.current));

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (window.confirm(t('panel.discard'))) blocker.proceed();
    else blocker.reset();
  }, [blocker]);

  function close() {
    if (holdsUnsaved(dialog.current) && !window.confirm(t('panel.discard'))) return;
    closing.current = true;
    dialog.current?.close();
  }

  return (
    <dialog
      ref={dialog}
      aria-label={t('panel.label')}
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
          {t('panel.openFull')}
        </Link>
        <button type="button" className={secondaryButton} onClick={close}>
          {t('common.close')}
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
