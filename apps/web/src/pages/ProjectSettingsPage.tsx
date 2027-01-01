import {
  type Member,
  type Project,
  projectRoleSchema,
  updateProjectSchema,
  visibilitySchema,
} from '@workcharter/shared';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { useValidatedForm } from '../api/form.js';
import {
  useCandidates,
  useMembers,
  useProject,
  useRemoveMember,
  useSetMember,
  useUpdateProject,
} from '../api/projects.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { Field } from '../components/Field.js';
import { SelectField } from '../components/SelectField.js';
import { button, input, secondaryButton } from '../components/styles.js';
import { FieldSettings } from './FieldSettings.js';
import { ImportExport } from './ImportExport.js';
import { PROJECT_ROLE_NAMES, VISIBILITY_NAMES } from './labels.js';
import { StatusSettings } from './StatusSettings.js';
import { WorkflowSettings } from './WorkflowSettings.js';

export function ProjectSettingsPage() {
  const { key = '' } = useParams();
  const project = useProject(key);

  if (project.error) return <ErrorMessage error={project.error} />;
  if (!project.data) return <p>Loading…</p>;
  if (!project.data.canManage) return <p>Only a project lead or an admin can change these.</p>;

  return (
    <>
      <p className="text-sm text-gray-600">
        <Link to={`/projects/${key}`} className="rounded hover:underline">
          {project.data.name}
        </Link>
      </p>
      <h1 className="text-2xl font-semibold">Project settings</h1>
      <Details project={project.data} />
      <StatusSettings project={project.data} />
      <WorkflowSettings project={project.data} />
      <FieldSettings project={project.data} />
      <Members projectKey={key} />
      <ImportExport projectKey={key} />
    </>
  );
}

function Details({ project }: { project: Project }) {
  const update = useUpdateProject(project.key);
  const { errors, check } = useValidatedForm(updateProjectSchema, update.error);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const changes = check(Object.fromEntries(new FormData(event.currentTarget)));
    if (changes) update.mutate(changes);
  }

  return (
    <form className="mt-6 max-w-md space-y-4" onSubmit={submit} noValidate>
      <ErrorMessage error={update.error} />
      <Field label="Project name" name="name" defaultValue={project.name} error={errors.name} />
      <SelectField label="Who can see it" name="visibility" defaultValue={project.visibility}>
        {visibilitySchema.options.map((visibility) => (
          <option key={visibility} value={visibility}>
            {VISIBILITY_NAMES[visibility]}
          </option>
        ))}
      </SelectField>
      <button type="submit" className={button} disabled={update.isPending}>
        Save
      </button>
      <output className="block text-sm text-green-800">{update.isSuccess && 'Saved.'}</output>
    </form>
  );
}

function Members({ projectKey }: { projectKey: string }) {
  const members = useMembers(projectKey);
  const candidates = useCandidates(projectKey);
  const setMember = useSetMember(projectKey);
  const removeMember = useRemoveMember(projectKey);
  const others = candidates.data?.filter(
    (candidate) => !members.data?.some((member) => member.id === candidate.id),
  );

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const userId = new FormData(event.currentTarget).get('userId');
    if (typeof userId === 'string') setMember.mutate({ userId, role: 'MEMBER' });
  }

  function row({ id, name, projectRole }: Member) {
    return (
      <li key={id} className="flex flex-wrap items-center gap-3 py-2">
        <span className="min-w-48 flex-1">{name}</span>
        <select
          aria-label={`Project role of ${name}`}
          className={`${input} w-auto!`}
          value={projectRole}
          onChange={(event) =>
            setMember.mutate({ userId: id, role: projectRoleSchema.parse(event.target.value) })
          }
        >
          {projectRoleSchema.options.map((role) => (
            <option key={role} value={role}>
              {PROJECT_ROLE_NAMES[role]}
            </option>
          ))}
        </select>
        <button type="button" className={secondaryButton} onClick={() => removeMember.mutate(id)}>
          Remove<span className="sr-only"> {name}</span>
        </button>
      </li>
    );
  }

  return (
    <section className="mt-10">
      <h2 className="text-lg font-medium">Members</h2>
      <ErrorMessage
        error={members.error ?? candidates.error ?? setMember.error ?? removeMember.error}
      />
      <ul className="divide-y divide-gray-200">{members.data?.map(row)}</ul>
      {others && others.length > 0 && (
        <form className="mt-4 flex max-w-md items-end gap-2" onSubmit={add}>
          <div className="flex-1">
            <SelectField label="Add a member" name="userId">
              {others.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </SelectField>
          </div>
          <button type="submit" className={button} disabled={setMember.isPending}>
            Add
          </button>
        </form>
      )}
    </section>
  );
}
