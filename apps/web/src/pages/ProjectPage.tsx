import type { ItemSummary, Project } from '@workcharter/shared';
import { useParams, useSearchParams } from 'react-router';
import { useItemTypes } from '../api/item-types.js';
import { useItems } from '../api/items.js';
import { useLiveUpdates } from '../api/live.js';
import { useProject } from '../api/projects.js';
import { useSprints } from '../api/sprints.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { AddInStatus } from './AddInStatus.js';
import { Board } from './Board.js';
import { DeletedItems } from './DeletedItems.js';
import { ProjectHeader } from './ProjectHeader.js';
import { ItemList } from './ItemList.js';
import { QuickAdd } from './QuickAdd.js';
import { applyView, groupBy, properties, type Property } from './view.js';
import { ViewBar } from './ViewBar.js';
import { t } from '../i18n.js';

export function ProjectPage() {
  const { key = '' } = useParams();
  const project = useProject(key);
  useLiveUpdates(key);

  if (project.error) return <ErrorMessage error={project.error} />;
  if (!project.data) return <p>{t('common.loading')}</p>;

  return (
    <>
      <ProjectHeader project={project.data} />

      {project.data.canEdit && (
        <div className="mt-6">
          <QuickAdd projectKey={key} label={t('project.newItemTitle')} />
        </div>
      )}

      <Items project={project.data} />

      {project.data.canEdit && <DeletedItems projectKey={key} />}
    </>
  );
}

function Items({ project }: { project: Project }) {
  const items = useItems(project.key);
  const [view, setView] = useSearchParams();

  const sprints = useSprints(project.key);
  const types = useItemTypes().map(({ value }) => value);
  const all = properties(project, items.data ?? [], sprints.data ?? [], types);
  const shown = applyView(items.data ?? [], all, view);
  const group = all.find((property) => property.id === view.get('group'));
  // replaced, so that typing in a filter does not fill up the back button
  const change = (next: URLSearchParams) => setView(next, { replace: true });

  return (
    <>
      <ViewBar
        projectKey={project.key}
        properties={all}
        view={view}
        onChange={change}
        canSave={project.canEdit}
      />

      <h2 className="mt-6 text-lg font-medium">{t('common.items')}</h2>
      <ErrorMessage error={items.error} />
      {items.isPending && <p>{t('common.loading')}</p>}
      {items.loadingMore && <output className="block text-sm">{t('common.loadingMore')}</output>}
      {items.data && shown.length === 0 && (
        <p className="text-muted">
          {items.data.length === 0 ? t('project.empty') : t('project.noMatches')}
        </p>
      )}
      {view.get('layout') === 'board' ? (
        <Board
          project={project}
          items={shown}
          order={items.data ?? []}
          manual={!view.get('sort')}
        />
      ) : (
        <List
          project={project}
          items={shown}
          order={view.get('sort') ? undefined : items.data}
          group={group}
        />
      )}
    </>
  );
}

interface ListProps {
  project: Project;
  items: ItemSummary[];
  /** Given while the view is in manual order. */
  order: ItemSummary[] | undefined;
  group: Property | undefined;
}

function List({ project, items, order, group }: ListProps) {
  if (!group) return <ItemList project={project} items={items} order={order} />;
  return groupBy(items, group).map(({ value, label, items: grouped }) => {
    const status = project.canEdit && project.statuses.find(({ id }) => id === value);
    return (
      <section key={value} className="mt-4">
        <h3 className="font-medium">{label}</h3>
        <ItemList project={project} items={grouped} />
        {status && <AddInStatus projectKey={project.key} status={status} />}
      </section>
    );
  });
}
