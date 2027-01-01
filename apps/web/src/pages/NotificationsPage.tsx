import { NOTIFICATION_PHRASES } from '@workcharter/shared';
import { useMarkRead, useNotifications } from '../api/notifications.js';
import { ItemLink } from '../components/ItemLink.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { secondaryButton } from '../components/styles.js';

export function NotificationsPage() {
  const notifications = useNotifications();
  const markRead = useMarkRead();

  if (notifications.error) return <ErrorMessage error={notifications.error} />;
  if (!notifications.data) return <p>Loading…</p>;

  return (
    <>
      <h1 className="text-2xl font-semibold">Notifications</h1>
      <ErrorMessage error={markRead.error} />
      {notifications.data.length === 0 && <p className="mt-4 text-muted">Nothing yet.</p>}
      {notifications.data.some((each) => !each.read) && (
        <button
          type="button"
          className={`${secondaryButton} mt-3`}
          onClick={() => markRead.mutate(undefined)}
        >
          Mark all as read
        </button>
      )}
      <ul className="mt-3 divide-y divide-line">
        {notifications.data.map((each) => (
          <li key={each.id} className="py-2">
            <ItemLink
              itemKey={each.itemKey}
              className={`rounded hover:underline ${each.read ? '' : 'font-semibold'}`}
              onClick={() => {
                if (!each.read) markRead.mutate(each.id);
              }}
            >
              {each.actor} {NOTIFICATION_PHRASES[each.kind]} {each.itemKey} {each.itemTitle}
              {!each.read && <span className="sr-only"> (unread)</span>}
            </ItemLink>
            <p className="text-sm text-muted">
              <time dateTime={each.createdAt}>{new Date(each.createdAt).toLocaleString()}</time>
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
