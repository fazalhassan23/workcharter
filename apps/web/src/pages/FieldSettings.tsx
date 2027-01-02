import {
  createFieldSchema,
  type Field as CustomFieldDefinition,
  type FieldType,
  fieldTypeSchema,
  hasOptions,
  type Project,
} from '@workcharter/shared';
import { type FormEvent, useState } from 'react';
import { useValidatedForm } from '../api/form.js';
import { useCreateField, useDeleteField, useUpdateField } from '../api/workflows.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { Field } from '../components/Field.js';
import { SelectField } from '../components/SelectField.js';
import { secondaryButton } from '../components/styles.js';
import { FIELD_TYPE_NAMES, splitList } from './labels.js';
import { t } from '../i18n.js';

export function FieldSettings({ project }: { project: Project }) {
  return (
    <section className="mt-10">
      <h2 className="text-lg font-medium">{t('fields.heading')}</h2>
      <ul className="divide-y divide-line">
        {project.fields.map((field) => (
          <FieldRow key={field.id} projectKey={project.key} field={field} />
        ))}
      </ul>
      <NewField projectKey={project.key} />
    </section>
  );
}

function FieldRow({ projectKey, field }: { projectKey: string; field: CustomFieldDefinition }) {
  const update = useUpdateField(projectKey);
  const remove = useDeleteField(projectKey);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = form.get('name');
    const options = form.get('options');
    update.mutate({
      id: field.id,
      name: typeof name === 'string' ? name : undefined,
      options: typeof options === 'string' ? splitList(options) : undefined,
    });
  }

  function confirmRemoval() {
    if (window.confirm(t('fields.confirmDelete', { name: field.name }))) {
      remove.mutate(field.id);
    }
  }

  return (
    <li className="py-3">
      <form className="max-w-md space-y-3" onSubmit={save}>
        <Field
          label={t('fields.ofType', { type: FIELD_TYPE_NAMES[field.type] })}
          name="name"
          defaultValue={field.name}
        />
        {hasOptions(field.type) && (
          <Field
            label={t('fields.optionsOf', { name: field.name })}
            name="options"
            defaultValue={field.options.join(', ')}
          />
        )}
        <div className="flex gap-2">
          <button type="submit" className={secondaryButton} disabled={update.isPending}>
            {t('common.save')}
            <span className="sr-only"> {field.name}</span>
          </button>
          <button type="button" className={secondaryButton} onClick={confirmRemoval}>
            {t('common.delete')}
            <span className="sr-only"> {field.name}</span>
          </button>
        </div>
      </form>
      <ErrorMessage error={update.error ?? remove.error} />
    </li>
  );
}

function NewField({ projectKey }: { projectKey: string }) {
  const create = useCreateField(projectKey);
  const { errors, check } = useValidatedForm(createFieldSchema, create.error);
  const [type, setType] = useState<FieldType>('TEXT');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const options = data.get('options');
    const field = check({
      name: data.get('name'),
      type,
      options: typeof options === 'string' ? splitList(options) : [],
    });
    if (field) create.mutate(field, { onSuccess: () => form.reset() });
  }

  return (
    <form className="mt-3 max-w-md space-y-3" onSubmit={submit} noValidate>
      <ErrorMessage error={create.error} />
      <Field label={t('fields.new')} name="name" autoComplete="off" error={errors.name} />
      <SelectField
        label={t('fields.kind')}
        value={type}
        onChange={(event) => setType(fieldTypeSchema.parse(event.target.value))}
      >
        {fieldTypeSchema.options.map((option) => (
          <option key={option} value={option}>
            {FIELD_TYPE_NAMES[option]}
          </option>
        ))}
      </SelectField>
      {hasOptions(type) && (
        <Field
          label={t('fields.options')}
          name="options"
          hint={t('fields.optionsHint')}
          error={errors.options}
        />
      )}
      <button type="submit" className={secondaryButton} disabled={create.isPending}>
        {t('fields.add')}
      </button>
    </form>
  );
}
