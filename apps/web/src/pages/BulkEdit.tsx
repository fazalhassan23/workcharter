import { type Project, prioritySchema, type UpdateItemInput } from '@workcharter/shared';
import { useState } from 'react';
import { useUpdateItem } from '../api/items.js';
import { useAssignees } from '../api/projects.js';
import { input, secondaryButton } from '../components/styles.js';
import { PRIORITY_NAMES } from './labels.js';
import { t } from '../i18n.js';

interface Props {
  keys: string[];
  project: Project;
  onClear: () => void;
}

/** The same change made to every ticked item. */
export function BulkEdit({ keys, project, onClear }: Props) {
  const assignees = useAssignees(project.key);
  const update = useUpdateItem();
  const [saving, setSaving] = useState(false);
  const [refused, setRefused] = useState<string[]>([]);

  async function apply(changes: UpdateItemInput) {
    setSaving(true);
    setRefused([]);
    // one at a time, and a refusal, such as a blocked move, does not stop the rest
    for (const key of keys) {
      try {
        await update.mutateAsync({ key, changes });
      } catch (error) {
        const reason = error instanceof Error ? error.message : t('bulk.notSaved');
        setRefused((all) => [...all, `${key}: ${reason}`]);
      }
    }
    setSaving(false);
  }

  const chooser = (
    label: string,
    choices: { value: string; name: string }[],
    changes: (value: string) => UpdateItemInput,
  ) => (
    <select
      aria-label={label}
      className={`${input} w-auto! text-sm`}
      value=""
      disabled={saving}
      onChange={(event) => void apply(changes(event.target.value))}
    >
      <option value="">{label}…</option>
      {choices.map(({ value, name }) => (
        <option key={value} value={value}>
          {name}
        </option>
      ))}
    </select>
  );

  return (
    <section
      aria-label={t('bulk.label')}
      className="sticky top-0 z-10 mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-accent bg-surface p-2"
    >
      <output className="text-sm font-medium">
        {saving ? t('common.saving') : t('bulk.selected', { count: keys.length })}
      </output>
      {chooser(
        t('bulk.setStatus'),
        project.statuses.map(({ id, name }) => ({ value: id, name })),
        (statusId) => ({ statusId }),
      )}
      {chooser(
        t('bulk.setPriority'),
        prioritySchema.options.map((value) => ({ value, name: PRIORITY_NAMES[value] })),
        (value) => ({ priority: prioritySchema.parse(value) }),
      )}
      {chooser(
        t('bulk.assignTo'),
        (assignees.data ?? []).map(({ id, name }) => ({ value: id, name })),
        (id) => ({ assigneeIds: [id] }),
      )}
      <button type="button" className={secondaryButton} onClick={onClear} disabled={saving}>
        {t('common.clear')}
      </button>
      {refused.length > 0 && (
        <ul role="alert" className="w-full text-sm text-danger">
          {refused.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
