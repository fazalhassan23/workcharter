import { createItemSchema } from '@workcharter/shared';
import type { FormEvent } from 'react';
import { useItemTypes } from '../api/item-types.js';
import { useCreateItem } from '../api/items.js';
import { useValidatedForm } from '../api/form.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { ItemLink } from '../components/ItemLink.js';
import { button, input } from '../components/styles.js';
import { t } from '../i18n.js';

interface Props {
  projectKey: string;
  label: string;
  parentKey?: string;
  /** Epics cannot go inside another item. */
  withoutEpics?: boolean;
}

/** Type a title and press Enter. */
export function QuickAdd({ projectKey, label, parentKey, withoutEpics }: Props) {
  const types = useItemTypes().filter(({ value }) => !withoutEpics || value !== 'EPIC');
  const createItem = useCreateItem(projectKey);
  const { errors, check } = useValidatedForm(createItemSchema, createItem.error);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = { ...Object.fromEntries(new FormData(form)), parentKey };
    const item = check(values);
    if (item) createItem.mutate(item, { onSuccess: () => form.reset() });
  }

  return (
    <form className="space-y-2" onSubmit={submit} noValidate>
      <ErrorMessage error={createItem.error} />
      <div className="flex flex-wrap gap-2">
        <input
          name="title"
          aria-label={label}
          aria-invalid={errors.title ? true : undefined}
          placeholder={label}
          autoComplete="off"
          className={`${input} min-w-48 flex-1 w-auto!`}
        />
        <select
          name="type"
          aria-label={t('common.type')}
          defaultValue="TASK"
          className={`${input} w-auto!`}
        >
          {types.map(({ value, label: name }) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </select>
        <button type="submit" className={button} disabled={createItem.isPending}>
          {t('common.add')}
        </button>
      </div>
      {errors.title && <p className="text-sm text-danger">{errors.title}</p>}
      {/* a new item goes to the end, which a long list does not show */}
      <output className="block text-sm text-muted">
        {createItem.data && (
          <>
            {t('quickAdd.added')}{' '}
            <ItemLink itemKey={createItem.data.key} className="underline">
              {createItem.data.key}: {createItem.data.title}
            </ItemLink>
          </>
        )}
      </output>
    </form>
  );
}
