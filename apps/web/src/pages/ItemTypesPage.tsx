import { useTitle } from '../components/useTitle.js';
import { createTypeSchema } from '@workcharter/shared';
import type { FormEvent } from 'react';
import { useValidatedForm } from '../api/form.js';
import { useCreateType, useCustomTypes, useDeleteType } from '../api/item-types.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { Field } from '../components/Field.js';
import { button, secondaryButton } from '../components/styles.js';
import { t } from '../i18n.js';

export function ItemTypesPage() {
  useTitle(t('layout.itemTypes'));
  const types = useCustomTypes();
  const create = useCreateType();
  const remove = useDeleteType();
  const { errors, check } = useValidatedForm(createTypeSchema, create.error);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const type = check(Object.fromEntries(new FormData(form)));
    if (type) create.mutate(type, { onSuccess: () => form.reset() });
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">{t('layout.itemTypes')}</h1>
      <p className="mt-2 text-muted">{t('types.intro')}</p>

      <form className="mt-4 flex max-w-md flex-wrap items-end gap-2" onSubmit={submit} noValidate>
        <ErrorMessage error={create.error} />
        <Field label={t('types.new')} name="name" autoComplete="off" error={errors.name} />
        <button type="submit" className={button} disabled={create.isPending}>
          {t('types.add')}
        </button>
      </form>

      <h2 className="mt-8 text-lg font-medium">{t('types.added')}</h2>
      <ErrorMessage error={types.error ?? remove.error} />
      {types.data?.length === 0 && <p className="text-muted">{t('types.none')}</p>}
      <ul className="max-w-md divide-y divide-line">
        {types.data?.map(({ id, name }) => (
          <li key={id} className="flex items-center justify-between gap-2 py-2">
            {name}
            <button
              type="button"
              className={secondaryButton}
              aria-label={t('types.delete', { name })}
              onClick={() => {
                if (window.confirm(t('types.confirmDelete', { name }))) remove.mutate(id);
              }}
            >
              {t('common.delete')}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
