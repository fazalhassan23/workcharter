import type { ItemSummary, Project } from '@workcharter/shared';
import { useUpdateItem } from '../api/items.js';
import { ItemLink } from '../components/ItemLink.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { input } from '../components/styles.js';
import { usePart } from '../components/usePart.js';
import { TYPE_NAMES } from './labels.js';

export function ItemList({ items, project }: { items: ItemSummary[]; project: Project }) {
  const { part, more } = usePart(items, 100);

  return (
    <>
      <ul className="divide-y divide-line">
        {part.map((item) => (
          <ItemRow key={item.key} item={item} project={project} />
        ))}
      </ul>
      {more}
    </>
  );
}

function ItemRow({ item, project }: { item: ItemSummary; project: Project }) {
  const updateItem = useUpdateItem();
  const { done, total } = item.children;

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-48 flex-1">
          <ItemLink itemKey={item.key} className="rounded font-medium hover:underline">
            {item.title}
          </ItemLink>
          <p className="text-sm text-muted">
            {[
              item.key,
              TYPE_NAMES[item.type],
              item.parent?.type === 'EPIC' && item.parent.title,
              item.points !== null && `${item.points} points`,
              total > 0 && `${done} of ${total} done`,
              item.dueDate && `due ${item.dueDate}`,
              item.assignees.map(({ name }) => name).join(', '),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <select
          aria-label={`Status of ${item.key}`}
          className={`${input} w-auto!`}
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
    </li>
  );
}
