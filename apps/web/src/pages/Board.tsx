import type { ItemSummary, Project } from '@workcharter/shared';
import { type DragEvent, type ReactNode, useState } from 'react';
import { useMoveItem } from '../api/items.js';
import { ItemLink } from '../components/ItemLink.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { input, secondaryButton } from '../components/styles.js';
import { usePart } from '../components/usePart.js';
import { TYPE_NAMES } from './labels.js';
import { keyBefore } from './view.js';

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

  function place(item: ItemSummary, statusId: string, afterKey: string | null) {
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
    if (!dragged || dragged.key === target?.key) return;

    const column = items.filter((item) => item.statusId === statusId && item.key !== dragged.key);
    let afterKey = current(dragged.key) ?? null;
    if (manual && target) afterKey = keyBefore(order, dragged.key, target.key);
    else if (manual) afterKey = column.at(-1)?.key ?? afterKey;
    place(dragged, statusId, afterKey);
    setDragged(null);
  }

  return (
    <>
      <ErrorMessage error={move.error} />
      <div className="mt-4 flex items-start gap-3 overflow-x-auto pb-4">
        {project.statuses.map((status) => {
          const cards = items.filter((item) => item.statusId === status.id);
          return (
            // dragging is an extra: each card also has a status list and move buttons
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
            <section
              key={status.id}
              aria-label={status.name}
              className="w-64 shrink-0 rounded-md bg-sunken p-2"
              onDragOver={(event) => event.preventDefault()}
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
                    onDragEnd={() => setDragged(null)}
                    onDrop={(event) => drop(event, status.id, item)}
                    className="rounded-md border border-line bg-surface p-2"
                  >
                    <ItemLink itemKey={item.key} className="rounded font-medium hover:underline">
                      {item.title}
                    </ItemLink>
                    <p className="text-sm text-muted">
                      {[
                        item.key,
                        TYPE_NAMES[item.type],
                        item.assignees.map(({ name }) => name).join(', '),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    {project.canEdit && (
                      <div className="mt-2 flex gap-1">
                        <select
                          aria-label={`Status of ${item.key}`}
                          className={`${input} min-w-0 flex-1 text-sm`}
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
                          <>
                            <button
                              type="button"
                              className={secondaryButton}
                              aria-label={`Move ${item.key} up`}
                              disabled={index === 0}
                              onClick={() => {
                                const above = cards[index - 1];
                                if (above) {
                                  place(item, status.id, keyBefore(order, item.key, above.key));
                                }
                              }}
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              className={secondaryButton}
                              aria-label={`Move ${item.key} down`}
                              disabled={index === cards.length - 1}
                              onClick={() => place(item, status.id, cards[index + 1]?.key ?? null)}
                            >
                              ↓
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </li>
                )}
              </Cards>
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
