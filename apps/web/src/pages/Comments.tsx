import { type Comment, commentInputSchema } from '@workcharter/shared';
import { type FormEvent, useRef, useState } from 'react';
import { useAddComment, useComments, useDeleteComment, useEditComment } from '../api/comments.js';
import { useMentionable } from '../api/notifications.js';
import { useMe } from '../api/session.js';
import { Markdown } from '../components/Markdown.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { input, secondaryButton } from '../components/styles.js';
import { t } from '../i18n.js';

export function Comments({ itemKey }: { itemKey: string }) {
  const comments = useComments(itemKey);
  const add = useAddComment(itemKey);

  return (
    <section className="mt-8">
      <h2 className="text-lg font-medium">{t('comments.heading')}</h2>
      <ErrorMessage error={comments.error} />
      <ol className="divide-y divide-line">
        {comments.data?.map((comment) => (
          <CommentRow key={comment.id} itemKey={itemKey} comment={comment} />
        ))}
      </ol>
      <CommentForm
        itemKey={itemKey}
        label={t('comments.new')}
        action={t('comments.add')}
        error={add.error}
        pending={add.isPending}
        onSave={(body, form) => add.mutate(body, { onSuccess: () => form.reset() })}
      />
    </section>
  );
}

function CommentRow({ itemKey, comment }: { itemKey: string; comment: Comment }) {
  const me = useMe();
  const edit = useEditComment(itemKey);
  const remove = useDeleteComment(itemKey);
  const [editing, setEditing] = useState(false);
  const own = me.data?.id === comment.author.id;

  return (
    <li className="py-3">
      <p className="text-sm text-muted">
        <span className="font-medium text-ink">{comment.author.name}</span>{' '}
        <time dateTime={comment.createdAt}>{new Date(comment.createdAt).toLocaleString()}</time>
        {comment.editedAt && ` ${t('comments.edited')}`}
      </p>
      {editing ? (
        <CommentForm
          itemKey={itemKey}
          label={t('comments.edit')}
          action={t('comments.save')}
          initial={comment.body}
          error={edit.error}
          pending={edit.isPending}
          onSave={(body) =>
            edit.mutate({ id: comment.id, body }, { onSuccess: () => setEditing(false) })
          }
        />
      ) : (
        <Markdown text={comment.body} />
      )}
      {own && (
        <div className="mt-1 flex gap-2">
          <button type="button" className={secondaryButton} onClick={() => setEditing(!editing)}>
            {editing ? t('common.cancel') : t('common.edit')}
          </button>
          <button
            type="button"
            className={secondaryButton}
            onClick={() => {
              if (window.confirm(t('comments.confirmDelete'))) remove.mutate(comment.id);
            }}
          >
            {t('common.delete')}
          </button>
        </div>
      )}
      <ErrorMessage error={remove.error} />
    </li>
  );
}

interface FormProps {
  itemKey: string;
  label: string;
  action: string;
  initial?: string;
  error: Error | null;
  pending: boolean;
  onSave: (body: string, form: HTMLFormElement) => void;
}

function CommentForm({ itemKey, label, action, initial, error, pending, onSave }: FormProps) {
  const people = useMentionable(itemKey);
  const box = useRef<HTMLTextAreaElement>(null);

  function mention(name: string) {
    const area = box.current;
    if (!area || !name) return;
    area.setRangeText(`@${name} `, area.selectionStart, area.selectionEnd, 'end');
    area.focus();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const parsed = commentInputSchema.safeParse(Object.fromEntries(new FormData(form)));
    // an empty box has nothing to say about itself, so the browser's own message does
    if (parsed.success) onSave(parsed.data.body, form);
  }

  return (
    <form className="mt-3 space-y-2" onSubmit={submit}>
      <textarea
        ref={box}
        className={input}
        name="body"
        rows={3}
        aria-label={label}
        defaultValue={initial}
        maxLength={10_000}
        required
      />
      <ErrorMessage error={error} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className={secondaryButton} disabled={pending}>
          {action}
        </button>
        <select
          aria-label={t('comments.mention')}
          className={`${input} w-auto! text-sm`}
          value=""
          onChange={(event) => mention(event.target.value)}
        >
          <option value="">{t('comments.mentionChoice')}</option>
          {people.data?.map((person) => (
            <option key={person.id} value={person.name}>
              {person.name}
            </option>
          ))}
        </select>
      </div>
    </form>
  );
}
