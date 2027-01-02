import {
  createStatusSchema,
  type Project,
  type Status,
  statusCategorySchema,
} from '@workcharter/shared';
import { type FormEvent, useState } from 'react';
import { useValidatedForm } from '../api/form.js';
import { useCreateStatus, useDeleteStatus, useUpdateStatus } from '../api/workflows.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { Field } from '../components/Field.js';
import { SelectField } from '../components/SelectField.js';
import { button, input, secondaryButton } from '../components/styles.js';
import { CATEGORY_NAMES } from './labels.js';
import { t } from '../i18n.js';

export function StatusSettings({ project }: { project: Project }) {
  return (
    <section className="mt-10">
      <h2 className="text-lg font-medium">{t('statuses.heading')}</h2>
      <p className="text-sm text-muted">{t('statuses.intro')}</p>
      <ul className="divide-y divide-line">
        {project.statuses.map((status, position) => (
          <StatusRow key={status.id} project={project} status={status} position={position} />
        ))}
      </ul>
      <NewStatus projectKey={project.key} />
    </section>
  );
}

interface RowProps {
  project: Project;
  status: Status;
  position: number;
}

function StatusRow({ project, status, position }: RowProps) {
  const update = useUpdateStatus(project.key);
  const remove = useDeleteStatus(project.key);
  const [removing, setRemoving] = useState(false);
  const others = project.statuses.filter((other) => other.id !== status.id);
  const move = (to: number) => update.mutate({ id: status.id, position: to });

  function rename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get('name');
    if (typeof name === 'string') update.mutate({ id: status.id, name });
  }

  function confirmRemoval(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const replacementId = new FormData(event.currentTarget).get('replacementId');
    if (typeof replacementId === 'string') remove.mutate({ id: status.id, replacementId });
  }

  return (
    <li className="space-y-2 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <form className="flex flex-1 gap-2" onSubmit={rename}>
          <input
            name="name"
            aria-label={t('statuses.nameOf', { name: status.name })}
            defaultValue={status.name}
            className={`${input} min-w-32 flex-1`}
          />
          <button type="submit" className={secondaryButton}>
            {t('statuses.rename')}
            <span className="sr-only"> {status.name}</span>
          </button>
        </form>
        <select
          aria-label={t('statuses.categoryOf', { name: status.name })}
          className={`${input} w-auto!`}
          value={status.category}
          onChange={(event) =>
            update.mutate({
              id: status.id,
              category: statusCategorySchema.parse(event.target.value),
            })
          }
        >
          {statusCategorySchema.options.map((category) => (
            <option key={category} value={category}>
              {CATEGORY_NAMES[category]}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={secondaryButton}
          aria-label={t('common.moveUp', { name: status.name })}
          disabled={position === 0}
          onClick={() => move(position - 1)}
        >
          ↑
        </button>
        <button
          type="button"
          className={secondaryButton}
          aria-label={t('common.moveDown', { name: status.name })}
          disabled={position === project.statuses.length - 1}
          onClick={() => move(position + 1)}
        >
          ↓
        </button>
        {others.length > 0 && (
          <button type="button" className={secondaryButton} onClick={() => setRemoving(!removing)}>
            {t('common.delete')}
            <span className="sr-only"> {status.name}</span>
          </button>
        )}
      </div>
      {removing && (
        <form className="flex max-w-md items-end gap-2" onSubmit={confirmRemoval}>
          <div className="flex-1">
            <SelectField
              label={t('statuses.moveItemsTo', { name: status.name })}
              name="replacementId"
            >
              {others.map((other) => (
                <option key={other.id} value={other.id}>
                  {other.name}
                </option>
              ))}
            </SelectField>
          </div>
          <button type="submit" className={button} disabled={remove.isPending}>
            {t('statuses.delete')}
          </button>
        </form>
      )}
      <ErrorMessage error={update.error ?? remove.error} />
    </li>
  );
}

function NewStatus({ projectKey }: { projectKey: string }) {
  const create = useCreateStatus(projectKey);
  const { errors, check } = useValidatedForm(createStatusSchema, create.error);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const status = check(Object.fromEntries(new FormData(form)));
    if (status) create.mutate(status, { onSuccess: () => form.reset() });
  }

  return (
    <form className="mt-3 max-w-md space-y-3" onSubmit={submit} noValidate>
      <ErrorMessage error={create.error} />
      <Field label={t('statuses.new')} name="name" autoComplete="off" error={errors.name} />
      <SelectField label={t('statuses.countsAs')} name="category">
        {statusCategorySchema.options.map((category) => (
          <option key={category} value={category}>
            {CATEGORY_NAMES[category]}
          </option>
        ))}
      </SelectField>
      <button type="submit" className={secondaryButton} disabled={create.isPending}>
        {t('statuses.add')}
      </button>
    </form>
  );
}
