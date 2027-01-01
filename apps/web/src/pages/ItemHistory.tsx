import { useHistory } from '../api/items.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { secondaryButton } from '../components/styles.js';

export function ItemHistory({ itemKey }: { itemKey: string }) {
  const history = useHistory(itemKey);

  return (
    <details className="mt-8">
      <summary className="cursor-pointer font-medium">History</summary>
      <ErrorMessage error={history.error} />
      <ol className="mt-2 space-y-1 text-sm">
        {history.data?.pages
          .flatMap((page) => page.events)
          .map((event) => (
            <li key={event.id}>
              {event.actor} {describe(event.field, event.oldValue, event.newValue)}
              <time dateTime={event.createdAt} className="ml-2 text-gray-600">
                {new Date(event.createdAt).toLocaleString()}
              </time>
            </li>
          ))}
      </ol>
      {history.hasNextPage && (
        <button
          type="button"
          className={`${secondaryButton} mt-2`}
          onClick={() => void history.fetchNextPage()}
          disabled={history.isFetchingNextPage}
        >
          Show older changes
        </button>
      )}
    </details>
  );
}

function describe(field: string, oldValue: string | null, newValue: string | null): string {
  if (field === 'created' || field === 'deleted' || field === 'restored') {
    return `${field} this item`;
  }
  if (field === 'attachment') {
    return newValue ? `attached ${newValue}` : `removed the file ${oldValue}`;
  }
  // descriptions are too long to quote in a line
  if (field === 'description') return 'changed the description';
  return `changed ${field} from ${oldValue || 'nothing'} to ${newValue || 'nothing'}`;
}
