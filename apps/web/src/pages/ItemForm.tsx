import {
  type Item,
  itemTypeSchema,
  prioritySchema,
  type Project,
  updateItemSchema,
} from '@workcharter/shared';
import { type FormEvent, useId, useState } from 'react';
import { useValidatedForm } from '../api/form.js';
import { useEpics, type useUpdateItem } from '../api/items.js';
import { useAssignees } from '../api/projects.js';
import { useSprints } from '../api/sprints.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { Field } from '../components/Field.js';
import { SelectField } from '../components/SelectField.js';
import { button, input } from '../components/styles.js';
import { CustomField, personChoices } from './CustomField.js';
import { changedFields } from './item-changes.js';
import { PRIORITY_NAMES, TYPE_NAMES } from './labels.js';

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
  const { errors, check } = useValidatedForm(updateItemSchema, updateItem.error);
  const descriptionId = useId();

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
      <fieldset disabled={!project.canEdit} className="space-y-4">
        <Field label="Title" name="title" defaultValue={original.title} error={errors.title} />
        <div className="grid gap-4 sm:grid-cols-3">
          <SelectField label="Status" name="statusId" defaultValue={original.statusId}>
            {project.statuses.map((status) => (
              <option key={status.id} value={status.id}>
                {status.name}
              </option>
            ))}
          </SelectField>
          <SelectField label="Type" name="type" defaultValue={original.type} error={errors.type}>
            {itemTypeSchema.options.map((type) => (
              <option key={type} value={type}>
                {TYPE_NAMES[type]}
              </option>
            ))}
          </SelectField>
          <SelectField label="Priority" name="priority" defaultValue={original.priority}>
            {prioritySchema.options.map((priority) => (
              <option key={priority} value={priority}>
                {PRIORITY_NAMES[priority]}
              </option>
            ))}
          </SelectField>
          <Field
            label="Start date"
            name="startDate"
            type="date"
            defaultValue={original.startDate ?? ''}
            error={errors.startDate}
          />
          <Field
            label="Due date"
            name="dueDate"
            type="date"
            defaultValue={original.dueDate ?? ''}
            error={errors.dueDate}
          />
          <Field
            label="Story points"
            name="points"
            type="number"
            min="0"
            defaultValue={original.points ?? ''}
            error={errors.points}
          />
          {inEpic && sprints.data && (
            <SelectField
              label="Sprint"
              name="sprintId"
              defaultValue={original.sprintId ?? ''}
              error={errors.sprintId}
            >
              <option value="">Backlog</option>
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
              label="Epic"
              name="parentKey"
              defaultValue={original.parent?.key ?? ''}
              error={errors.parentKey}
            >
              <option value="">None</option>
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
          label="Labels"
          name="labels"
          defaultValue={original.labels.join(', ')}
          hint="Separate labels with commas"
          error={errors.labels}
        />
        <fieldset>
          <legend className="font-medium">Assignees</legend>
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
          {errors.assigneeIds && <p className="text-sm text-red-700">{errors.assigneeIds}</p>}
        </fieldset>
        <div>
          <label htmlFor={descriptionId} className="mb-1 block font-medium">
            Description
          </label>
          <textarea
            id={descriptionId}
            name="description"
            rows={8}
            className={input}
            defaultValue={original.description}
          />
        </div>
        {project.canEdit && (
          <button type="submit" className={button} disabled={updateItem.isPending}>
            Save
          </button>
        )}
      </fieldset>
    </form>
  );
}
