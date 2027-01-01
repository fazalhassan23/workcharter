import { Link, useParams } from 'react-router';
import { useItems } from '../api/items.js';
import { useProject } from '../api/projects.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { secondaryButton } from '../components/styles.js';
import { DeletedItems } from './DeletedItems.js';
import { ItemList } from './ItemList.js';
import { QuickAdd } from './QuickAdd.js';

export function ProjectPage() {
  const { key = '' } = useParams();
  const project = useProject(key);
  const items = useItems(key);

  if (project.error) return <ErrorMessage error={project.error} />;
  if (!project.data) return <p>Loading…</p>;

  const all = items.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <>
      <p className="text-sm text-gray-600">{project.data.space.name}</p>
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="mr-auto text-2xl font-semibold">{project.data.name}</h1>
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

      <h2 className="mt-8 text-lg font-medium">Items</h2>
      <ErrorMessage error={items.error} />
      {items.isPending && <p>Loading…</p>}
      {items.data && all.length === 0 && <p className="text-gray-600">Nothing here yet.</p>}
      <ItemList items={all} project={project.data} />
      {items.hasNextPage && (
        <button
          type="button"
          className={secondaryButton}
          disabled={items.isFetchingNextPage}
          onClick={() => void items.fetchNextPage()}
        >
          Load more
        </button>
      )}

      {project.data.canEdit && <DeletedItems projectKey={key} />}
    </>
  );
}
