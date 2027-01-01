import { RESTORE_DAYS } from '@workcharter/shared';
import { useDeletedItems, useRestoreItem } from '../api/items.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { secondaryButton } from '../components/styles.js';

export function DeletedItems({ projectKey }: { projectKey: string }) {
  const deleted = useDeletedItems(projectKey);
  const restore = useRestoreItem();
  if (!deleted.data?.length) return null;

  return (
    <details className="mt-8">
      <summary className="cursor-pointer font-medium">Deleted items</summary>
      <p className="mt-2 text-sm text-gray-600">These can be restored for {RESTORE_DAYS} days.</p>
      <ErrorMessage error={restore.error} />
      <ul className="divide-y divide-gray-200">
        {deleted.data.map((item) => (
          <li key={item.key} className="flex items-center gap-3 py-2">
            <span className="flex-1">
              {item.key} {item.title}
            </span>
            <button
              type="button"
              className={secondaryButton}
              disabled={restore.isPending}
              onClick={() => restore.mutate(item.key)}
            >
              Restore<span className="sr-only"> {item.key}</span>
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
