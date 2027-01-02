import { createViewSchema } from '@workcharter/shared';
import type { FormEvent } from 'react';
import { useValidatedForm } from '../api/form.js';
import { useCreateView, useDeleteView, useViews } from '../api/views.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { input, secondaryButton } from '../components/styles.js';
import type { Property } from './view.js';
import { t } from '../i18n.js';

interface Props {
  projectKey: string;
  properties: Property[];
  view: URLSearchParams;
  onChange: (view: URLSearchParams) => void;
  canSave: boolean;
}

const control = `${input} w-auto! text-sm`;

export function ViewBar({ projectKey, properties, view, onChange, canSave }: Props) {
  const layout = view.get('layout') ?? 'list';

  function set(name: string, value: string) {
    const next = new URLSearchParams(view);
    if (value) next.set(name, value);
    else next.delete(name);
    onChange(next);
  }

  const sortable = properties.filter((property) => property.id !== 'q');
  const groupable = properties.filter((property) => property.choices);

  return (
    <div className="mt-6 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {(['list', 'board'] as const).map((name) => (
          <button
            key={name}
            type="button"
            className={`${secondaryButton} capitalize aria-pressed:bg-accent-soft`}
            aria-pressed={layout === name}
            onClick={() => set('layout', name)}
          >
            {t(`views.${name}`)}
          </button>
        ))}
        <label className="flex items-center gap-1 text-sm">
          {t('views.sortBy')}
          <select
            className={control}
            value={view.get('sort') ?? ''}
            onChange={(event) => set('sort', event.target.value)}
          >
            <option value="">{t('views.manual')}</option>
            <option value="title">{t('common.title')}</option>
            {sortable.map((property) => (
              <option key={property.id} value={property.id}>
                {property.label}
              </option>
            ))}
          </select>
        </label>
        {layout === 'list' && (
          <label className="flex items-center gap-1 text-sm">
            {t('views.groupBy')}
            <select
              className={control}
              value={view.get('group') ?? ''}
              onChange={(event) => set('group', event.target.value)}
            >
              <option value="">{t('views.nothing')}</option>
              {groupable.map((property) => (
                <option key={property.id} value={property.id}>
                  {property.label}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <details>
        <summary className="cursor-pointer font-medium">{t('views.filters')}</summary>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {properties.map((property) => (
            <label key={property.id} className="text-sm">
              {property.label}
              {property.choices ? (
                <select
                  className={`${input} text-sm`}
                  value={view.get(property.id) ?? ''}
                  onChange={(event) => set(property.id, event.target.value)}
                >
                  <option value="">{t('views.any')}</option>
                  {property.choices.map((choice) => (
                    <option key={choice.value} value={choice.value}>
                      {choice.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  className={`${input} text-sm`}
                  value={view.get(property.id) ?? ''}
                  onChange={(event) => set(property.id, event.target.value)}
                />
              )}
            </label>
          ))}
        </div>
        <button
          type="button"
          className={`${secondaryButton} mt-2`}
          onClick={() => onChange(new URLSearchParams({ layout }))}
        >
          {t('common.clear')}
        </button>
      </details>

      <SavedViews projectKey={projectKey} view={view} onChange={onChange} canSave={canSave} />
    </div>
  );
}

function SavedViews({ projectKey, view, onChange, canSave }: Omit<Props, 'properties'>) {
  const views = useViews(projectKey);
  const create = useCreateView(projectKey);
  const remove = useDeleteView(projectKey);
  const { errors, check } = useValidatedForm(createViewSchema, create.error);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const saved = check({
      name: data.get('name'),
      shared: data.has('shared'),
      query: view.toString(),
    });
    if (saved) create.mutate(saved, { onSuccess: () => form.reset() });
  }

  return (
    <details>
      <summary className="cursor-pointer font-medium">{t('views.saved')}</summary>
      <ErrorMessage error={views.error ?? create.error ?? remove.error} />
      <ul className="mt-2 space-y-1">
        {views.data?.map((saved) => (
          <li key={saved.id} className="flex items-center gap-2">
            <button
              type="button"
              className="rounded hover:underline"
              onClick={() => onChange(new URLSearchParams(saved.query))}
            >
              {saved.name}
            </button>
            {saved.shared && <span className="text-sm text-muted">{t('views.shared')}</span>}
            {saved.canDelete && (
              <button
                type="button"
                className={secondaryButton}
                onClick={() => remove.mutate(saved.id)}
              >
                {t('common.delete')}
                <span className="sr-only"> {t('views.deleteNamed', { name: saved.name })}</span>
              </button>
            )}
          </li>
        ))}
      </ul>
      {canSave && (
        <form className="mt-2 flex flex-wrap items-center gap-2" onSubmit={save} noValidate>
          <input
            name="name"
            aria-label={t('views.name')}
            placeholder={t('views.namePlaceholder')}
            aria-invalid={errors.name ? true : undefined}
            className={control}
          />
          <label className="flex items-center gap-1 text-sm">
            <input type="checkbox" name="shared" />
            {t('views.share')}
          </label>
          <button type="submit" className={secondaryButton} disabled={create.isPending}>
            {t('views.save')}
          </button>
          {errors.name && <p className="text-sm text-danger">{errors.name}</p>}
        </form>
      )}
    </details>
  );
}
