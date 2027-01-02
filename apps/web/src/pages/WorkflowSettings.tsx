import { type Project, REQUIRABLE, type Transition, type Workflow } from '@workcharter/shared';
import type { FormEvent } from 'react';
import { useSaveWorkflow, useWorkflow } from '../api/workflows.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { SelectField } from '../components/SelectField.js';
import { secondaryButton } from '../components/styles.js';
import { t } from '../i18n.js';

export function WorkflowSettings({ project }: { project: Project }) {
  const workflow = useWorkflow(project.key);

  return (
    <section className="mt-10">
      <h2 className="text-lg font-medium">{t('workflow.heading')}</h2>
      <ErrorMessage error={workflow.error} />
      {workflow.data && <Rules project={project} workflow={workflow.data} />}
    </section>
  );
}

function Rules({ project, workflow }: { project: Project; workflow: Workflow }) {
  const save = useSaveWorkflow(project.key);
  const { restrictMoves, transitions } = workflow;

  const statusName = (id: string) => project.statuses.find((status) => status.id === id)?.name;
  const needs: [string, string][] = [
    ...Object.entries(REQUIRABLE),
    ...project.fields.map((field): [string, string] => [field.id, field.name]),
  ];
  const needNames = new Map(needs);
  const describe = ({ fromId, toId }: Transition) =>
    t('workflow.move', { from: statusName(fromId) ?? '', to: statusName(toId) ?? '' });
  const statusOptions = project.statuses.map((status) => (
    <option key={status.id} value={status.id}>
      {status.name}
    </option>
  ));

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const values = (name: string) => form.getAll(name).filter((value) => typeof value === 'string');
    const [fromId = ''] = values('fromId');
    const [toId = ''] = values('toId');
    const rest = transitions.filter((rule) => rule.fromId !== fromId || rule.toId !== toId);
    const transition = { fromId, toId, required: values('required') };
    save.mutate(
      { restrictMoves, transitions: [...rest, transition] },
      { onSuccess: () => element.reset() },
    );
  }

  return (
    <>
      <label className="mt-2 flex items-center gap-2">
        <input
          type="checkbox"
          checked={restrictMoves}
          disabled={save.isPending}
          onChange={(event) => save.mutate({ restrictMoves: event.target.checked, transitions })}
        />
        {t('workflow.restrict')}
      </label>
      <p className="text-sm text-muted">
        {restrictMoves ? t('workflow.restricted') : t('workflow.free')}
      </p>
      <ErrorMessage error={save.error} />

      <ul className="divide-y divide-line">
        {transitions.map((rule) => (
          <li key={`${rule.fromId} ${rule.toId}`} className="flex items-center gap-3 py-2">
            <span className="flex-1">
              {describe(rule)}
              {rule.required.length > 0 && (
                <span className="text-sm text-muted">
                  {' '}
                  {t('workflow.needs', {
                    list: rule.required.map((need) => needNames.get(need)).join(', '),
                  })}
                </span>
              )}
            </span>
            <button
              type="button"
              className={secondaryButton}
              onClick={() =>
                save.mutate({
                  restrictMoves,
                  transitions: transitions.filter((other) => other !== rule),
                })
              }
            >
              {t('common.remove')}
              <span className="sr-only"> {t('workflow.removeMove', { move: describe(rule) })}</span>
            </button>
          </li>
        ))}
      </ul>

      {project.statuses.length > 1 && (
        <form className="mt-3 max-w-md space-y-3" onSubmit={add}>
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField label={t('workflow.from')} name="fromId">
              {statusOptions}
            </SelectField>
            <SelectField
              label={t('workflow.to')}
              name="toId"
              defaultValue={project.statuses[1]?.id}
            >
              {statusOptions}
            </SelectField>
          </div>
          <fieldset>
            <legend className="font-medium">{t('workflow.requires')}</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {needs.map(([value, name]) => (
                <label key={value} className="flex items-center gap-2">
                  <input type="checkbox" name="required" value={value} />
                  {name}
                </label>
              ))}
            </div>
          </fieldset>
          <button type="submit" className={secondaryButton} disabled={save.isPending}>
            {t('workflow.add')}
          </button>
        </form>
      )}
    </>
  );
}
