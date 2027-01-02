import { useId, useState } from 'react';
import { Markdown } from '../components/Markdown.js';
import { input, secondaryButton } from '../components/styles.js';
import { t } from '../i18n.js';

/** Reads as formatted text until someone chooses to change it. */
export function Description({ text, canEdit }: { text: string; canEdit: boolean }) {
  const id = useId();
  const [editing, setEditing] = useState(text === '');

  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label htmlFor={id} className="font-medium">
          {t('description.label')}
        </label>
        {!editing && canEdit && (
          <button type="button" className={secondaryButton} onClick={() => setEditing(true)}>
            {t('description.edit')}
          </button>
        )}
      </div>
      {!editing && <Markdown text={text} />}
      {/* stays in the form while hidden, so that saving keeps it */}
      <textarea
        id={id}
        name="description"
        rows={8}
        className={input}
        hidden={!editing}
        defaultValue={text}
        aria-describedby={`${id}-hint`}
      />
      <p id={`${id}-hint`} className="text-sm text-muted" hidden={!editing}>
        {t('description.markdownHint')}
      </p>
    </div>
  );
}
