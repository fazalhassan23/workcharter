import { useKeptFocus } from '../components/useKeptFocus.js';
import type { ItemSummary, Project } from '@workcharter/shared';
import { type DragEvent, type ReactNode, useState } from 'react';
import { useMoveItem } from '../api/items.js';
import { ItemLink } from '../components/ItemLink.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { quiet, reveal } from '../components/styles.js';
import { usePart } from '../components/usePart.js';
import { AddInStatus } from './AddInStatus.js';
import { PRIORITY_NAMES, typeName } from './labels.js';
import { MoveButtons } from './MoveButtons.js';
import { keyBefore } from './view.js';
import { t } from '../i18n.js';

interface Props {
  project: Project;
  /** What the view shows, in the order it shows it. */
  items: ItemSummary[];
  /** Every item of the project in manual order. */
  order: ItemSummary[];
  /** Cards can be reordered only while the view is in manual order. */
  manual: boolean;
}

/** One column for each status. Cards can be dragged, or moved with their own controls. */
export function Board({ project, items, order, manual }: Props) {
  const move = useMoveItem();
  const [dragged, setDragged] = useState<ItemSummary | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const keepFocus = useKeptFocus(items);

  function place(item: ItemSummary, statusId: string, afterKey: string | null) {
    keepFocus();
    move.mutate({
      key: item.key,
      statusId: statusId === item.statusId ? undefined : statusId,
      afterKey,
    });
  }

  // where an item already is, for a move that only changes its status
  const current = (key: string) => order[order.findIndex((item) => item.key === key) - 1]?.key;

  function drop(event: DragEvent, statusId: string, target?: ItemSummary) {
    event.preventDefault();
    event.stopPropagation();
    setOver(null);
    if (!dragged || dragged.key === target?.key) return;

    const column = items.filter((item) => item.statusId === statusId && item.key !== dragged.key);
    let afterKey = current(dragged.key) ?? null;
    if (manual && target) afterKey = keyBefore(order, dragged.key, target.key);
    else if (manual) afterKey = column.at(-1)?.key ?? afterKey;
    place(dragged, statusId, afterKey);
    setDragged(null);
  }

  const up = (item: ItemSummary, statusId: string, above?: ItemSummary) =>
    above && (() => place(item, statusId, keyBefore(order, item.key, above.key)));
  const down = (item: ItemSummary, statusId: string, below?: ItemSummary) =>
    below && (() => place(item, statusId, below.key));

  return (
    <>
      <ErrorMessage error={move.error} />
      <div className="relative mt-4 flex items-start gap-3 overflow-x-auto pb-4">
        {project.statuses.map((status) => {
          const cards = items.filter((item) => item.statusId === status.id);
          return (
            // dragging is an extra: each card also has a status list and move buttons
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
            <section
              key={status.id}
              aria-label={status.name}
              className={`max-w-80 min-w-56 flex-1 rounded-lg bg-sunken p-2 ${over === status.id ? 'outline-2 outline-accent' : ''}`}
              onDragOver={(event) => {
                event.preventDefault();
                if (dragged) setOver(status.id);
              }}
              onDrop={(event) => drop(event, status.id)}
            >
              <h3 className="px-1 font-medium">
                {status.name} <span className="text-muted">{cards.length}</span>
              </h3>
              <Cards cards={cards}>
                {(item, index) => (
                  // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
                  <li
                    key={item.key}
                    draggable={project.canEdit}
                    onDragStart={() => setDragged(item)}
                    onDragEnd={() => {
                      setDragged(null);
                      setOver(null);
                    }}
                    onDrop={(event) => drop(event, status.id, item)}
                    className="group rounded-lg border border-line bg-surface p-2 shadow-sm hover:border-line-strong"
                  >
                    <ItemLink itemKey={item.key} className="rounded font-medium hover:underline">
                      {item.title}
                    </ItemLink>
                    <p className="text-sm text-muted">
                      {[
                        item.key,
                        typeName(item.type),
                        item.priority !== 'MEDIUM' && PRIORITY_NAMES[item.priority],
                        item.dueDate && t('list.due', { date: item.dueDate }),
                        item.assignees.map(({ name }) => name).join(', '),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    {project.canEdit && (
                      <div className="mt-2 flex gap-1">
                        <select
                          aria-label={t('list.statusOf', { key: item.key })}
                          className={`${quiet} ${reveal} min-w-0 flex-1`}
                          value={item.statusId}
                          onChange={(event) =>
                            place(item, event.target.value, current(item.key) ?? null)
                          }
                        >
                          {project.statuses.map(({ id, name }) => (
                            <option key={id} value={id}>
                              {name}
                            </option>
                          ))}
                        </select>
                        {manual && (
                          <span className={reveal}>
                            <MoveButtons
                              itemKey={item.key}
                              onUp={up(item, status.id, cards[index - 1])}
                              onDown={down(item, status.id, cards[index + 1])}
                            />
                          </span>
                        )}
                      </div>
                    )}
                  </li>
                )}
              </Cards>
              {project.canEdit && <AddInStatus projectKey={project.key} status={status} />}
            </section>
          );
        })}
      </div>
    </>
  );
}

interface CardsProps {
  cards: ItemSummary[];
  children: (item: ItemSummary, index: number) => ReactNode;
}

function Cards({ cards, children }: CardsProps) {
  const { part, more } = usePart(cards, 50);

  return (
    <>
      <ul className="mt-2 min-h-16 space-y-2">{part.map(children)}</ul>
      {more}
    </>
  );
}
