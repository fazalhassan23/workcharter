import { createSpaceSchema } from '@workcharter/shared';
import type { FormEvent } from 'react';
import { useValidatedForm } from '../api/form.js';
import { useCreateSpace } from '../api/projects.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { Field } from '../components/Field.js';
import { secondaryButton } from '../components/styles.js';
import { t } from '../i18n.js';

export function NewSpaceForm() {
  const createSpace = useCreateSpace();
  const { errors, check } = useValidatedForm(createSpaceSchema, createSpace.error);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const space = check(Object.fromEntries(new FormData(form)));
    if (space) createSpace.mutate(space, { onSuccess: () => form.reset() });
  }

  return (
    <form className="max-w-sm space-y-3" onSubmit={submit} noValidate>
      <ErrorMessage error={createSpace.error} />
      <Field
        label={t('space.name')}
        name="name"
        autoComplete="off"
        hint={t('space.hint')}
        required
        error={errors.name}
      />
      <button type="submit" className={secondaryButton} disabled={createSpace.isPending}>
        {t('space.create')}
      </button>
    </form>
  );
}
