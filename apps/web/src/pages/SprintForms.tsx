import { createSprintSchema, type Sprint, startSprintSchema } from '@workcharter/shared';
import type { FormEvent } from 'react';
import { useValidatedForm } from '../api/form.js';
import {
  useCloseSprint,
  useCreateSprint,
  useDeleteSprint,
  useStartSprint,
} from '../api/sprints.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { Field } from '../components/Field.js';
import { SelectField } from '../components/SelectField.js';
import { button, secondaryButton } from '../components/styles.js';

export function NewSprintForm({ projectKey }: { projectKey: string }) {
  const create = useCreateSprint(projectKey);
  const { errors, check } = useValidatedForm(createSprintSchema, create.error);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const sprint = check(Object.fromEntries(new FormData(form)));
    if (sprint) create.mutate(sprint, { onSuccess: () => form.reset() });
  }

  return (
    <form className="mt-10 max-w-md space-y-3" onSubmit={submit} noValidate>
      <h2 className="text-lg font-medium">New sprint</h2>
      <ErrorMessage error={create.error} />
      <Field label="Sprint name" name="name" autoComplete="off" error={errors.name} />
      <Field label="Goal" name="goal" autoComplete="off" error={errors.goal} />
      <button type="submit" className={secondaryButton} disabled={create.isPending}>
        Create sprint
      </button>
    </form>
  );
}

interface Props {
  projectKey: string;
  sprint: Sprint;
  /** The open sprints, to offer as a destination for unfinished items. */
  sprints: Sprint[];
}

export function SprintControls(props: Props) {
  return props.sprint.state === 'ACTIVE' ? <Close {...props} /> : <Start {...props} />;
}

const day = (offset: number) =>
  new Date(Date.now() + offset * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

function Start({ projectKey, sprint }: Props) {
  const start = useStartSprint(projectKey);
  const remove = useDeleteSprint(projectKey);
  const { errors, check } = useValidatedForm(startSprintSchema, start.error);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const dates = check(Object.fromEntries(new FormData(event.currentTarget)));
    if (dates) start.mutate({ id: sprint.id, ...dates });
  }

  return (
    <form className="mt-3 flex flex-wrap items-end gap-3" onSubmit={submit} noValidate>
      <Field
        label="Start date"
        name="startDate"
        type="date"
        defaultValue={day(0)}
        error={errors.startDate}
      />
      <Field
        label="End date"
        name="endDate"
        type="date"
        defaultValue={day(13)}
        error={errors.endDate}
      />
      <button type="submit" className={button} disabled={start.isPending}>
        Start sprint
      </button>
      <button type="button" className={secondaryButton} onClick={() => remove.mutate(sprint.id)}>
        Delete<span className="sr-only"> {sprint.name}</span>
      </button>
      <ErrorMessage error={start.error ?? remove.error} />
    </form>
  );
}

function Close({ projectKey, sprint, sprints }: Props) {
  const close = useCloseSprint(projectKey);
  const planned = sprints.filter((other) => other.state === 'PLANNED');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = new FormData(event.currentTarget).get('moveTo');
    const moveToSprintId = typeof target === 'string' && target ? target : null;
    close.mutate({ id: sprint.id, moveToSprintId });
  }

  return (
    <form className="mt-3 flex flex-wrap items-end gap-3" onSubmit={submit}>
      <SelectField label="Move unfinished items to" name="moveTo">
        <option value="">Backlog</option>
        {planned.map((other) => (
          <option key={other.id} value={other.id}>
            {other.name}
          </option>
        ))}
      </SelectField>
      <button type="submit" className={button} disabled={close.isPending}>
        Close sprint
      </button>
      <ErrorMessage error={close.error} />
    </form>
  );
}
