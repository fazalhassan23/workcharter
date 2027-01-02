import {
  createProjectSchema,
  type Space,
  templateSchema,
  visibilitySchema,
} from '@workcharter/shared';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useValidatedForm } from '../api/form.js';
import { useCreateProject } from '../api/projects.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { Field } from '../components/Field.js';
import { SelectField } from '../components/SelectField.js';
import { button } from '../components/styles.js';
import { TEMPLATE_NAMES, VISIBILITY_NAMES } from './labels.js';
import { t } from '../i18n.js';

export function NewProjectForm({ spaces }: { spaces: Space[] }) {
  const createProject = useCreateProject();
  const { errors, check } = useValidatedForm(createProjectSchema, createProject.error);
  const navigate = useNavigate();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const project = check(Object.fromEntries(new FormData(event.currentTarget)));
    if (!project) return;
    createProject.mutate(project, { onSuccess: ({ key }) => navigate(`/projects/${key}`) });
  }

  return (
    <form className="space-y-4" onSubmit={submit} noValidate>
      <ErrorMessage error={createProject.error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={t('project.name')}
          name="name"
          autoComplete="off"
          required
          error={errors.name}
        />
        <Field
          label={t('project.key')}
          name="key"
          autoComplete="off"
          hint={t('project.keyHint')}
          required
          error={errors.key}
        />
        <SelectField label={t('project.space')} name="spaceId" error={errors.spaceId}>
          {spaces.map((space) => (
            <option key={space.id} value={space.id}>
              {space.name}
            </option>
          ))}
        </SelectField>
        <SelectField label={t('project.template')} name="template">
          {templateSchema.options.map((template) => (
            <option key={template} value={template}>
              {TEMPLATE_NAMES[template]}
            </option>
          ))}
        </SelectField>
        <SelectField label={t('project.visibility')} name="visibility">
          {visibilitySchema.options.map((visibility) => (
            <option key={visibility} value={visibility}>
              {VISIBILITY_NAMES[visibility]}
            </option>
          ))}
        </SelectField>
      </div>
      <button type="submit" className={button} disabled={createProject.isPending}>
        {t('project.create')}
      </button>
    </form>
  );
}
