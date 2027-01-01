import { createTypeSchema } from '@workcharter/shared';
import type { FormEvent } from 'react';
import { useValidatedForm } from '../api/form.js';
import { useCreateType, useCustomTypes, useDeleteType } from '../api/item-types.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { Field } from '../components/Field.js';
import { button, secondaryButton } from '../components/styles.js';

export function ItemTypesPage() {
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
      <h1 className="text-2xl font-semibold">Item types</h1>
      <p className="mt-2 text-muted">
        Every project has Epic, Story, Task and Bug. A type added here works like a task and is
        offered in every project.
      </p>

      <form className="mt-4 flex max-w-md flex-wrap items-end gap-2" onSubmit={submit} noValidate>
        <ErrorMessage error={create.error} />
        <Field label="New type" name="name" autoComplete="off" error={errors.name} />
        <button type="submit" className={button} disabled={create.isPending}>
          Add type
        </button>
      </form>

      <h2 className="mt-8 text-lg font-medium">Added types</h2>
      <ErrorMessage error={types.error ?? remove.error} />
      {types.data?.length === 0 && <p className="text-muted">None yet.</p>}
      <ul className="max-w-md divide-y divide-line">
        {types.data?.map(({ id, name }) => (
          <li key={id} className="flex items-center justify-between gap-2 py-2">
            {name}
            <button
              type="button"
              className={secondaryButton}
              aria-label={`Delete ${name}`}
              onClick={() => {
                if (window.confirm(`Delete the type ${name}?`)) remove.mutate(id);
              }}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
