import { useHistory } from '../api/items.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { secondaryButton } from '../components/styles.js';
import { t } from '../i18n.js';

export function ItemHistory({ itemKey }: { itemKey: string }) {
  const history = useHistory(itemKey);

  return (
    <details className="mt-8">
      <summary className="cursor-pointer font-medium">{t('history.heading')}</summary>
      <ErrorMessage error={history.error} />
      <ol className="mt-2 space-y-1 text-sm">
        {history.data?.pages
          .flatMap((page) => page.events)
          .map((event) => (
            <li key={event.id}>
              {event.actor} {describe(event.field, event.oldValue, event.newValue)}
              <time dateTime={event.createdAt} className="ml-2 text-muted">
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
          {t('history.older')}
        </button>
      )}
    </details>
  );
}

/** What the server calls the parts of an item, as people read them. */
const FIELD_NAMES = new Map([
  ['assignees', t('history.field.assignees')],
  ['due date', t('history.field.dueDate')],
  ['labels', t('history.field.labels')],
  ['parent', t('history.field.parent')],
  ['points', t('history.field.points')],
  ['priority', t('history.field.priority')],
  ['sprint', t('history.field.sprint')],
  ['start date', t('history.field.startDate')],
  ['status', t('history.field.status')],
  ['title', t('history.field.title')],
  ['type', t('history.field.type')],
]);

function describe(field: string, oldValue: string | null, newValue: string | null): string {
  if (field === 'created' || field === 'deleted' || field === 'restored') {
    return t(`history.${field}`);
  }
  if (field === 'attachment') {
    return newValue
      ? t('history.attached', { name: newValue })
      : t('history.removedFile', { name: oldValue ?? '' });
  }
  // descriptions are too long to quote in a line
  if (field === 'description') return t('history.description');
  return t('history.changed', {
    // one of the project's own fields is recorded under its name
    field: FIELD_NAMES.get(field) ?? field,
    from: oldValue || t('history.nothing'),
    to: newValue || t('history.nothing'),
  });
}
