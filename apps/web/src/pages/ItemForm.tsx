import { type Item, prioritySchema, type Project, updateItemSchema } from '@workcharter/shared';
import { type FormEvent, useState } from 'react';
import { useValidatedForm } from '../api/form.js';
import { useEpics, type useUpdateItem } from '../api/items.js';
import { useItemTypes } from '../api/item-types.js';
import { useAssignees } from '../api/projects.js';
import { useSprints } from '../api/sprints.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { Field } from '../components/Field.js';
import { SelectField } from '../components/SelectField.js';
import { button } from '../components/styles.js';
import { CustomField, personChoices } from './CustomField.js';
import { Description } from './Description.js';
import { changedFields } from './item-changes.js';
import { PRIORITY_NAMES } from './labels.js';
import { t } from '../i18n.js';

interface Props {
  item: Item;
  project: Project;
  updateItem: ReturnType<typeof useUpdateItem>;
  onSaved: () => void;
}

export function ItemForm({ item, project, updateItem, onSaved }: Props) {
  // what the fields were filled from, kept even if newer data arrives while editing
  const [original] = useState(item);
  const assignees = useAssignees(project.key);
  const epics = useEpics(project.key);
  const sprints = useSprints(project.key);
  const types = useItemTypes();
  const { errors, check } = useValidatedForm(updateItemSchema, updateItem.error);

  const isSubItem = original.parent !== null && original.parent.type !== 'EPIC';
  const inEpic = !isSubItem && original.type !== 'EPIC';
  // people already on the item stay listed even if they can no longer be added
  const people = new Map(
    [...original.assignees, ...(assignees.data ?? [])].map((person) => [person.id, person.name]),
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const changes = check(
      changedFields(original, project.fields, new FormData(event.currentTarget)),
    );
    if (changes) updateItem.mutate({ key: original.key, changes }, { onSuccess: onSaved });
  }

  return (
    <form onSubmit={submit} noValidate>
      <ErrorMessage error={updateItem.error} />
      {/* a fieldset is otherwise as wide as its widest line of code, and the page with it */}
      <fieldset disabled={!project.canEdit} className="min-w-0 space-y-4">
        <Field
          label={t('common.title')}
          name="title"
          defaultValue={original.title}
          error={errors.title}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <SelectField label={t('common.status')} name="statusId" defaultValue={original.statusId}>
            {project.statuses.map((status) => (
              <option key={status.id} value={status.id}>
                {status.name}
              </option>
            ))}
          </SelectField>
          {/* remounted once added types arrive, so that the item's own shows as chosen */}
          <SelectField
            key={types.length}
            label={t('common.type')}
            name="type"
            defaultValue={original.type}
            error={errors.type}
          >
            {types.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
          <SelectField
            label={t('common.priority')}
            name="priority"
            defaultValue={original.priority}
          >
            {prioritySchema.options.map((priority) => (
              <option key={priority} value={priority}>
                {PRIORITY_NAMES[priority]}
              </option>
            ))}
          </SelectField>
          <Field
            label={t('common.startDate')}
            name="startDate"
            type="date"
            defaultValue={original.startDate ?? ''}
            error={errors.startDate}
          />
          <Field
            label={t('common.dueDate')}
            name="dueDate"
            type="date"
            defaultValue={original.dueDate ?? ''}
            error={errors.dueDate}
          />
          <Field
            label={t('item.points')}
            name="points"
            type="number"
            min="0"
            defaultValue={original.points ?? ''}
            error={errors.points}
          />
          {inEpic && sprints.data && (
            <SelectField
              label={t('common.sprint')}
              name="sprintId"
              defaultValue={original.sprintId ?? ''}
              error={errors.sprintId}
            >
              <option value="">{t('common.backlog')}</option>
              {sprints.data
                // a closed sprint is listed only for the items it finished with
                .filter((sprint) => sprint.state !== 'CLOSED' || sprint.id === original.sprintId)
                .map((sprint) => (
                  <option key={sprint.id} value={sprint.id}>
                    {sprint.name}
                  </option>
                ))}
            </SelectField>
          )}
          {inEpic && epics.data && (
            <SelectField
              label={t('item.epic')}
              name="parentKey"
              defaultValue={original.parent?.key ?? ''}
              error={errors.parentKey}
            >
              <option value="">{t('common.none')}</option>
              {epics.data.map((epic) => (
                <option key={epic.key} value={epic.key}>
                  {epic.title}
                </option>
              ))}
            </SelectField>
          )}
        </div>
        {project.fields.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-3">
            {project.fields.map((field) => (
              // remounted once the names arrive, so a chosen person shows as selected
              <CustomField
                key={`${field.id} ${assignees.data?.length}`}
                field={field}
                value={original.custom[field.id]}
                people={personChoices(original.fieldPeople, assignees.data ?? [])}
                error={errors[`custom.${field.id}`]}
              />
            ))}
          </div>
        )}
        <Field
          label={t('item.labels')}
          name="labels"
          defaultValue={original.labels.join(', ')}
          hint={t('item.labelsHint')}
          error={errors.labels}
        />
        <fieldset>
          <legend className="font-medium">{t('item.assignees')}</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {[...people].map(([id, name]) => (
              <label key={id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="assigneeIds"
                  value={id}
                  defaultChecked={original.assignees.some((person) => person.id === id)}
                />
                {name}
              </label>
            ))}
          </div>
          {errors.assigneeIds && <p className="text-sm text-danger">{errors.assigneeIds}</p>}
        </fieldset>
        <Description text={original.description} canEdit={project.canEdit} />
        {project.canEdit && (
          <button type="submit" className={button} disabled={updateItem.isPending}>
            {t('common.save')}
          </button>
        )}
      </fieldset>
    </form>
  );
}
