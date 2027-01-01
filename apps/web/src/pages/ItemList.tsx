import type { ItemSummary, Project } from '@workcharter/shared';
import { type DragEvent, type ReactNode, useState } from 'react';
import { useMoveItem, useUpdateItem } from '../api/items.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { quiet, reveal } from '../components/styles.js';
import { usePart } from '../components/usePart.js';
import { InlineTitle } from './InlineTitle.js';
import { TYPE_NAMES } from './labels.js';
import { MoveButtons } from './MoveButtons.js';
import { RowControls } from './RowControls.js';
import { keyBefore } from './view.js';

interface Props {
  items: ItemSummary[];
  project: Project;
  /** Every item of the project in manual order. Given when rows can be reordered. */
  order?: ItemSummary[];
}

export function ItemList({ items, project, order }: Props) {
  const { part, more } = usePart(items, 100);
  const move = useMoveItem();
  const [dragged, setDragged] = useState<string | null>(null);
  // a draggable row would take over selecting text in a field inside it
  const [inField, setInField] = useState(false);
  const reorder = project.canEdit ? order : undefined;

  function place(key: string, target: ItemSummary) {
    if (!reorder || key === target.key) return;
    const position = (wanted: string) => reorder.findIndex((item) => item.key === wanted);
    // going down lands after the row it is dropped on, going up lands before it
    const down = position(key) < position(target.key);
    move.mutate({ key, afterKey: down ? target.key : keyBefore(reorder, key, target.key) });
  }

  function drop(event: DragEvent, target: ItemSummary) {
    event.preventDefault();
    if (dragged) place(dragged, target);
    setDragged(null);
  }

  return (
    <>
      <ErrorMessage error={move.error} />
      {items.length > 0 && (
        <ul className="mt-2 divide-y divide-line rounded-lg border border-line bg-surface">
          {part.map((item, index) => {
            const above = items[index - 1];
            const below = items[index + 1];
            return (
              // dragging is an extra: the move buttons do the same
              // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
              <li
                key={item.key}
                className="group px-3 py-2 first:rounded-t-lg last:rounded-b-lg hover:bg-hover"
                draggable={reorder !== undefined && !inField}
                // decided at the press: a field that is removed never says it lost focus
                onPointerDown={(event) => setInField(event.target instanceof HTMLInputElement)}
                onDragStart={() => setDragged(item.key)}
                onDragEnd={() => setDragged(null)}
                onDragOver={(event) => {
                  if (dragged) event.preventDefault();
                }}
                onDrop={(event) => drop(event, item)}
              >
                <ItemRow item={item} project={project}>
                  {reorder && (
                    <span className={reveal}>
                      <MoveButtons
                        itemKey={item.key}
                        onUp={above && (() => place(item.key, above))}
                        onDown={below && (() => place(item.key, below))}
                      />
                    </span>
                  )}
                </ItemRow>
              </li>
            );
          })}
        </ul>
      )}
      {more}
    </>
  );
}

interface RowProps {
  item: ItemSummary;
  project: Project;
  children: ReactNode;
}

function ItemRow({ item, project, children }: RowProps) {
  const updateItem = useUpdateItem();
  const { done, total } = item.children;

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
        <div className="min-w-48 flex-1">
          <InlineTitle
            item={item}
            canEdit={project.canEdit}
            onRename={(title) => updateItem.mutate({ key: item.key, changes: { title } })}
          />
          <p className="text-sm text-muted">
            {[
              item.key,
              TYPE_NAMES[item.type],
              item.parent?.type === 'EPIC' && item.parent.title,
              item.points !== null && `${item.points} points`,
              total > 0 && `${done} of ${total} done`,
              // those who can edit see these in the controls beside the title
              !project.canEdit && item.dueDate && `due ${item.dueDate}`,
              !project.canEdit && item.assignees.map(({ name }) => name).join(', '),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        {children}
        {project.canEdit && (
          <RowControls
            item={item}
            onChange={(changes) => updateItem.mutate({ key: item.key, changes })}
          />
        )}
        <select
          aria-label={`Status of ${item.key}`}
          className={`${quiet} border-line! font-medium`}
          value={item.statusId}
          disabled={!project.canEdit}
          onChange={(event) =>
            updateItem.mutate({ key: item.key, changes: { statusId: event.target.value } })
          }
        >
          {project.statuses.map((status) => (
            <option key={status.id} value={status.id}>
              {status.name}
            </option>
          ))}
        </select>
      </div>
      <ErrorMessage error={updateItem.error} />
    </>
  );
}
