import type { ItemSummary, Project } from '@workcharter/shared';
import { Link, useParams, useSearchParams } from 'react-router';
import { useItems } from '../api/items.js';
import { useLiveUpdates } from '../api/live.js';
import { useProject } from '../api/projects.js';
import { useSprints } from '../api/sprints.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { Board } from './Board.js';
import { DeletedItems } from './DeletedItems.js';
import { ItemList } from './ItemList.js';
import { QuickAdd } from './QuickAdd.js';
import { applyView, groupBy, properties } from './view.js';
import { ViewBar } from './ViewBar.js';

export function ProjectPage() {
  const { key = '' } = useParams();
  const project = useProject(key);
  useLiveUpdates(key);

  if (project.error) return <ErrorMessage error={project.error} />;
  if (!project.data) return <p>Loading…</p>;

  return (
    <>
      <p className="text-sm text-gray-600">{project.data.space.name}</p>
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="mr-auto text-2xl font-semibold">{project.data.name}</h1>
        <Link to={`/projects/${key}/sprints`} className="rounded hover:underline">
          Backlog and sprints
        </Link>
        <Link to={`/projects/${key}/reports`} className="rounded hover:underline">
          Reports
        </Link>
        {project.data.canManage && (
          <Link to={`/projects/${key}/settings`} className="rounded hover:underline">
            Project settings
          </Link>
        )}
      </div>

      {project.data.canEdit && (
        <div className="mt-6">
          <QuickAdd projectKey={key} label="New item title" />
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
  const all = properties(project, items.data ?? [], sprints.data ?? []);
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

      <h2 className="mt-6 text-lg font-medium">Items</h2>
      <ErrorMessage error={items.error} />
      {items.isPending && <p>Loading…</p>}
      {items.loadingMore && <output className="block text-sm">Loading more items…</output>}
      {items.data && shown.length === 0 && (
        <p className="text-gray-600">
          {items.data.length === 0 ? 'Nothing here yet.' : 'Nothing matches these filters.'}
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
        <List project={project} items={shown} groups={group && groupBy(shown, group)} />
      )}
    </>
  );
}

interface ListProps {
  project: Project;
  items: ItemSummary[];
  groups: ReturnType<typeof groupBy> | undefined;
}

function List({ project, items, groups }: ListProps) {
  if (!groups) return <ItemList project={project} items={items} />;
  return groups.map((group) => (
    <section key={group.value} className="mt-4">
      <h3 className="font-medium">{group.label}</h3>
      <ItemList project={project} items={group.items} />
    </section>
  ));
}
