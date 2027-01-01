import { createItemSchema, type ItemType, itemTypeSchema } from '@workcharter/shared';
import type { FormEvent } from 'react';
import { useCreateItem } from '../api/items.js';
import { useValidatedForm } from '../api/form.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { button, input } from '../components/styles.js';
import { TYPE_NAMES } from './labels.js';

interface Props {
  projectKey: string;
  label: string;
  parentKey?: string;
  types?: readonly ItemType[];
}

/** Type a title and press Enter. */
export function QuickAdd({ projectKey, label, parentKey, types = itemTypeSchema.options }: Props) {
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
        <select name="type" aria-label="Type" defaultValue="TASK" className={`${input} w-auto!`}>
          {types.map((type) => (
            <option key={type} value={type}>
              {TYPE_NAMES[type]}
            </option>
          ))}
        </select>
        <button type="submit" className={button} disabled={createItem.isPending}>
          Add
        </button>
      </div>
      {errors.title && <p className="text-sm text-red-700">{errors.title}</p>}
    </form>
  );
}
