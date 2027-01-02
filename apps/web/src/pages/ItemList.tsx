import { useKeptFocus } from '../components/useKeptFocus.js';
import type { ItemSummary, Project } from '@workcharter/shared';
import { type DragEvent, type ReactNode, useState } from 'react';
import { useMoveItem, useUpdateItem } from '../api/items.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { quiet, reveal } from '../components/styles.js';
import { usePart } from '../components/usePart.js';
import { BulkEdit } from './BulkEdit.js';
import { InlineTitle } from './InlineTitle.js';
import { typeName } from './labels.js';
import { MoveButtons } from './MoveButtons.js';
import { RowControls } from './RowControls.js';
import { keyBefore } from './view.js';
import { t } from '../i18n.js';

interface Props {
  items: ItemSummary[];
  project: Project;
  /** Every item of the project in manual order. Given when rows can be reordered. */
  order?: ItemSummary[];
}

export function ItemList({ items, project, order }: Props) {
  const { part, more } = usePart(items, 100);
  const move = useMoveItem();
  const keepFocus = useKeptFocus(items);
  const [dragged, setDragged] = useState<string | null>(null);
  // a draggable row would take over selecting text in a field inside it
  const [inField, setInField] = useState(false);
  const reorder = project.canEdit ? order : undefined;
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  // an item filtered out of sight is not changed along with the rest
  const selected = items.flatMap((item) => (ticked.has(item.key) ? [item.key] : []));

  function tick(key: string, on: boolean) {
    const next = new Set(ticked);
    if (on) next.add(key);
    else next.delete(key);
    setTicked(next);
  }

  function place(key: string, target: ItemSummary) {
    if (!reorder || key === target.key) return;
    const position = (wanted: string) => reorder.findIndex((item) => item.key === wanted);
    // going down lands after the row it is dropped on, going up lands before it
    const down = position(key) < position(target.key);
    keepFocus();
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
      {selected.length > 0 && (
        <BulkEdit keys={selected} project={project} onClear={() => setTicked(new Set())} />
      )}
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
                <ItemRow
                  item={item}
                  project={project}
                  ticked={ticked.has(item.key)}
                  onTick={(on) => tick(item.key, on)}
                >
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
  ticked: boolean;
  onTick: (on: boolean) => void;
  children: ReactNode;
}

function ItemRow({ item, project, ticked, onTick, children }: RowProps) {
  const updateItem = useUpdateItem();
  const { done, total } = item.children;

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
        {project.canEdit && (
          <input
            type="checkbox"
            aria-label={t('list.select', { key: item.key })}
            className={`mr-1 size-4 ${ticked ? '' : reveal}`}
            checked={ticked}
            onChange={(event) => onTick(event.target.checked)}
          />
        )}
        <div className="min-w-48 flex-1">
          <InlineTitle
            item={item}
            canEdit={project.canEdit}
            onRename={(title) => updateItem.mutate({ key: item.key, changes: { title } })}
          />
          <p className="text-sm text-muted">
            {[
              item.key,
              typeName(item.type),
              item.parent?.type === 'EPIC' && item.parent.title,
              item.points !== null && t('common.points', { count: item.points }),
              total > 0 && t('list.done', { done, total }),
              // those who can edit see these in the controls beside the title
              !project.canEdit && item.dueDate && t('list.due', { date: item.dueDate }),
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
          aria-label={t('list.statusOf', { key: item.key })}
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
