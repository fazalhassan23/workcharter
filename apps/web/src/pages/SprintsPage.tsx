import type { ItemSummary, Project, Sprint } from '@workcharter/shared';
import { Link, useParams } from 'react-router';
import { useItems, useMoveItem, useUpdateItem } from '../api/items.js';
import { useLiveUpdates } from '../api/live.js';
import { useProject } from '../api/projects.js';
import { useSprints } from '../api/sprints.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { input, secondaryButton } from '../components/styles.js';
import { usePart } from '../components/usePart.js';
import { TYPE_NAMES } from './labels.js';
import { NewSprintForm, SprintControls } from './SprintForms.js';
import { keyBefore } from './view.js';

export function SprintsPage() {
  const { key = '' } = useParams();
  const project = useProject(key);
  const sprints = useSprints(key);
  const items = useItems(key);
  useLiveUpdates(key);

  const error = project.error ?? sprints.error ?? items.error;
  if (error) return <ErrorMessage error={error} />;
  if (!project.data || !sprints.data || !items.data) return <p>Loading…</p>;

  const all = items.data;
  const open = sprints.data.filter((sprint) => sprint.state !== 'CLOSED');
  // the running sprint first, as that is the one people come to see
  const ordered = open.toSorted(
    (a, b) => Number(b.state === 'ACTIVE') - Number(a.state === 'ACTIVE'),
  );
  const done = new Set(
    project.data.statuses.filter((status) => status.category === 'DONE').map(({ id }) => id),
  );
  const backlog = all.filter(
    (item) => !item.sprintId && item.type !== 'EPIC' && !done.has(item.statusId),
  );
  const shared = { project: project.data, sprints: open, order: all };

  return (
    <>
      <p className="text-sm text-gray-600">
        <Link to={`/projects/${key}`} className="rounded hover:underline">
          {project.data.name}
        </Link>
      </p>
      <h1 className="text-2xl font-semibold">Backlog and sprints</h1>

      {items.loadingMore && <output className="block text-sm">Loading more items…</output>}

      {ordered.map((sprint) => (
        <SprintSection
          key={sprint.id}
          {...shared}
          sprint={sprint}
          items={all.filter((item) => item.sprintId === sprint.id)}
        />
      ))}

      <section aria-label="Backlog" className="mt-8">
        <h2 className="text-lg font-medium">Backlog</h2>
        {backlog.length === 0 && <p className="text-gray-600">The backlog is empty.</p>}
        <Rows {...shared} items={backlog} />
      </section>

      {project.data.canEdit && <NewSprintForm projectKey={key} />}
    </>
  );
}

interface Shared {
  project: Project;
  sprints: Sprint[];
  /** Every item of the project in manual order. */
  order: ItemSummary[];
  items: ItemSummary[];
}

function SprintSection({ sprint, ...rest }: Shared & { sprint: Sprint }) {
  const points = rest.items.reduce((sum, item) => sum + (item.points ?? 0), 0);
  const running = sprint.state === 'ACTIVE';

  return (
    <section aria-label={sprint.name} className="mt-8 rounded-md border border-gray-300 p-3">
      <div className="flex flex-wrap items-baseline gap-3">
        <h2 className="text-lg font-medium">{sprint.name}</h2>
        <p className="mr-auto text-sm text-gray-600">
          {running ? `Running, ${sprint.startDate} to ${sprint.endDate}` : 'Not started'} · {points}{' '}
          points
        </p>
        {running && (
          <Link
            to={`/projects/${rest.project.key}?layout=board&sprint=${sprint.id}`}
            className="rounded hover:underline"
          >
            Sprint board
          </Link>
        )}
      </div>
      {sprint.goal && <p className="text-sm">{sprint.goal}</p>}
      <Rows {...rest} />
      {rest.items.length === 0 && <p className="text-sm text-gray-600">No items yet.</p>}
      {rest.project.canEdit && (
        <SprintControls projectKey={rest.project.key} sprint={sprint} sprints={rest.sprints} />
      )}
    </section>
  );
}

/** Items in their manual order, each with a way to re-order it and to put it in a sprint. */
function Rows({ project, sprints, order, items }: Shared) {
  const update = useUpdateItem();
  const move = useMoveItem();
  const { part, more } = usePart(items, 100);

  return (
    <>
      <ErrorMessage error={update.error ?? move.error} />
      <ul className="divide-y divide-gray-200">
        {part.map((item, index) => (
          <li key={item.key} className="flex flex-wrap items-center gap-2 py-2">
            <div className="min-w-48 flex-1">
              <Link to={`/items/${item.key}`} className="rounded font-medium hover:underline">
                {item.title}
              </Link>
              <p className="text-sm text-gray-600">
                {item.key} · {TYPE_NAMES[item.type]} ·{' '}
                {item.points === null ? 'not estimated' : `${item.points} points`}
              </p>
            </div>
            {project.canEdit && (
              <>
                <select
                  aria-label={`Sprint of ${item.key}`}
                  className={`${input} w-auto! text-sm`}
                  value={item.sprintId ?? ''}
                  onChange={(event) =>
                    update.mutate({
                      key: item.key,
                      changes: { sprintId: event.target.value || null },
                    })
                  }
                >
                  <option value="">Backlog</option>
                  {sprints.map((sprint) => (
                    <option key={sprint.id} value={sprint.id}>
                      {sprint.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className={secondaryButton}
                  aria-label={`Move ${item.key} up`}
                  disabled={index === 0}
                  onClick={() => {
                    const above = items[index - 1];
                    if (above) {
                      move.mutate({
                        key: item.key,
                        afterKey: keyBefore(order, item.key, above.key),
                      });
                    }
                  }}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={secondaryButton}
                  aria-label={`Move ${item.key} down`}
                  disabled={index === items.length - 1}
                  onClick={() => {
                    const below = items[index + 1];
                    if (below) move.mutate({ key: item.key, afterKey: below.key });
                  }}
                >
                  ↓
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
      {more}
    </>
  );
}
