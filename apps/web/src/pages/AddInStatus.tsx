import { type CreateItemInput, createItemSchema, type Status } from '@workcharter/shared';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useValidatedForm } from '../api/form.js';
import { useCreateItem, useUpdateItem } from '../api/items.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { input, quiet } from '../components/styles.js';
import { t } from '../i18n.js';

/** Adds tasks where the person is looking: at the foot of a column or group. */
export function AddInStatus({ projectKey, status }: { projectKey: string; status: Status }) {
  const [open, setOpen] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const create = useCreateItem(projectKey);
  const update = useUpdateItem();
  const { errors, check } = useValidatedForm(createItemSchema, create.error);

  useEffect(() => {
    if (open) field.current?.focus();
  }, [open]);

  // not `mutate`, whose callbacks run only for the last of several quick additions
  async function add(item: CreateItemInput) {
    const created = await create.mutateAsync(item);
    // a new item starts in the first status; moving it lets the workflow rules apply
    if (created.statusId !== status.id) {
      await update.mutateAsync({ key: created.key, changes: { statusId: status.id } });
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const item = check(Object.fromEntries(new FormData(form)));
    if (!item) return;
    // cleared at once, so that the next title can be typed while this one is saved
    form.reset();
    // the refusal is shown above the field, which gets the title back if still empty
    add(item).catch(() => {
      if (field.current && !field.current.value) field.current.value = item.title;
    });
  }

  if (!open) {
    return (
      <button type="button" className={`${quiet} mt-1 text-muted`} onClick={() => setOpen(true)}>
        <span aria-hidden="true">+ </span>
        {t('addInStatus.button')}{' '}
        <span className="sr-only">{t('addInStatus.toStatus', { status: status.name })}</span>
      </button>
    );
  }

  return (
    <form className="mt-2" onSubmit={submit} noValidate>
      <ErrorMessage error={create.error ?? update.error} />
      <input
        ref={field}
        name="title"
        aria-label={t('addInStatus.label', { status: status.name })}
        aria-invalid={errors.title ? true : undefined}
        placeholder={t('addInStatus.placeholder')}
        autoComplete="off"
        className={`${input} text-sm`}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false);
        }}
        onBlur={(event) => {
          if (!event.currentTarget.value) setOpen(false);
        }}
      />
      {errors.title && <p className="text-sm text-danger">{errors.title}</p>}
    </form>
  );
}
