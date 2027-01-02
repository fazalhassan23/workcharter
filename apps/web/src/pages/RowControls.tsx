import { type ItemSummary, prioritySchema, type UpdateItemInput } from '@workcharter/shared';
import { useAssignees } from '../api/projects.js';
import { quiet } from '../components/styles.js';
import { PRIORITY_NAMES } from './labels.js';
import { t } from '../i18n.js';

interface Props {
  item: ItemSummary;
  onChange: (changes: UpdateItemInput) => void;
}

/** Who, when and how urgent, changed without opening the item. */
export function RowControls({ item, onChange }: Props) {
  const assignees = useAssignees(item.key.split('-')[0] ?? '');
  const [first, ...others] = item.assignees;
  // people already on the item stay listed even if they can no longer be added
  const people = new Map(
    [...item.assignees, ...(assignees.data ?? [])].map((person) => [person.id, person.name]),
  );

  return (
    <>
      {others.length > 0 ? (
        // a single choice would drop the others, so several people are changed on the item
        <span className="max-w-40 truncate text-sm">
          {item.assignees.map(({ name }) => name).join(', ')}
        </span>
      ) : (
        <select
          aria-label={t('list.assigneeOf', { key: item.key })}
          className={`${quiet} max-w-40`}
          value={first?.id ?? ''}
          onChange={(event) =>
            onChange({ assigneeIds: event.target.value ? [event.target.value] : [] })
          }
        >
          <option value="">{t('list.nobody')}</option>
          {[...people].map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      )}
      <input
        // refilled when someone else changes it
        key={item.dueDate}
        type="date"
        aria-label={t('list.dueDateOf', { key: item.key })}
        className={quiet}
        defaultValue={item.dueDate ?? ''}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
        }}
        // saved on leaving, because typing a date passes through other dates
        onBlur={(event) => {
          const { value, validity } = event.currentTarget;
          if (!validity.badInput && value !== (item.dueDate ?? '')) {
            onChange({ dueDate: value || null });
          }
        }}
      />
      <select
        aria-label={t('list.priorityOf', { key: item.key })}
        className={quiet}
        value={item.priority}
        onChange={(event) => onChange({ priority: prioritySchema.parse(event.target.value) })}
      >
        {prioritySchema.options.map((priority) => (
          <option key={priority} value={priority}>
            {PRIORITY_NAMES[priority]}
          </option>
        ))}
      </select>
    </>
  );
}
