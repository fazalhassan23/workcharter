import type { ItemSummary, Project, Sprint } from '@workcharter/shared';
import { Link, useParams } from 'react-router';
import { useItems, useMoveItem, useUpdateItem } from '../api/items.js';
import { useLiveUpdates } from '../api/live.js';
import { useProject } from '../api/projects.js';
import { useSprints } from '../api/sprints.js';
import { ItemLink } from '../components/ItemLink.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { ProjectHeader } from './ProjectHeader.js';
import { input, secondaryButton } from '../components/styles.js';
import { usePart } from '../components/usePart.js';
import { typeName } from './labels.js';
import { NewSprintForm, SprintControls } from './SprintForms.js';
import { keyBefore } from './view.js';
import { t } from '../i18n.js';

export function SprintsPage() {
  const { key = '' } = useParams();
  const project = useProject(key);
  const sprints = useSprints(key);
  const items = useItems(key);
  useLiveUpdates(key);

  const error = project.error ?? sprints.error ?? items.error;
  if (error) return <ErrorMessage error={error} />;
  if (!project.data || !sprints.data || !items.data) return <p>{t('common.loading')}</p>;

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
      <ProjectHeader project={project.data} page={t('common.backlogAndSprints')} />

      {items.loadingMore && <output className="block text-sm">{t('common.loadingMore')}</output>}

      {ordered.map((sprint) => (
        <SprintSection
          key={sprint.id}
          {...shared}
          sprint={sprint}
          items={all.filter((item) => item.sprintId === sprint.id)}
        />
      ))}

      <section aria-label={t('common.backlog')} className="mt-8">
        <h2 className="text-lg font-medium">{t('common.backlog')}</h2>
        {backlog.length === 0 && <p className="text-muted">{t('sprints.emptyBacklog')}</p>}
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
    <section aria-label={sprint.name} className="mt-8 rounded-md border border-line p-3">
      <div className="flex flex-wrap items-baseline gap-3">
        <h2 className="text-lg font-medium">{sprint.name}</h2>
        <p className="mr-auto text-sm text-muted">
          {running
            ? t('sprints.running', { from: sprint.startDate, to: sprint.endDate })
            : t('sprints.notStarted')}{' '}
          · {t('common.points', { count: points })}
        </p>
        {running && (
          <Link
            to={`/projects/${rest.project.key}?layout=board&sprint=${sprint.id}`}
            className="rounded hover:underline"
          >
            {t('sprints.board')}
          </Link>
        )}
      </div>
      {sprint.goal && <p className="text-sm">{sprint.goal}</p>}
      <Rows {...rest} />
      {rest.items.length === 0 && <p className="text-sm text-muted">{t('sprints.noItems')}</p>}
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
      <ul className="divide-y divide-line">
        {part.map((item, index) => (
          <li key={item.key} className="flex flex-wrap items-center gap-2 py-2">
            <div className="min-w-48 flex-1">
              <ItemLink itemKey={item.key} className="rounded font-medium hover:underline">
                {item.title}
              </ItemLink>
              <p className="text-sm text-muted">
                {item.key} · {typeName(item.type)} ·{' '}
                {item.points === null
                  ? t('sprints.notEstimated')
                  : t('common.points', { count: item.points })}
              </p>
            </div>
            {project.canEdit && (
              <>
                <select
                  aria-label={t('list.sprintOf', { key: item.key })}
                  className={`${input} w-auto! text-sm`}
                  value={item.sprintId ?? ''}
                  onChange={(event) =>
                    update.mutate({
                      key: item.key,
                      changes: { sprintId: event.target.value || null },
                    })
                  }
                >
                  <option value="">{t('common.backlog')}</option>
                  {sprints.map((sprint) => (
                    <option key={sprint.id} value={sprint.id}>
                      {sprint.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className={secondaryButton}
                  aria-label={t('common.moveUp', { name: item.key })}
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
                  aria-label={t('common.moveDown', { name: item.key })}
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
