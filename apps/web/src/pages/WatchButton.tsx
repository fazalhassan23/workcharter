import { useSetWatch, useWatch } from '../api/notifications.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { secondaryButton } from '../components/styles.js';

export function WatchButton({ itemKey }: { itemKey: string }) {
  const watch = useWatch(itemKey);
  const setWatch = useSetWatch(itemKey);
  if (!watch.data) return null;
  const { watching } = watch.data;

  return (
    <>
      <button
        type="button"
        className={secondaryButton}
        onClick={() => setWatch.mutate(!watching)}
        disabled={setWatch.isPending}
      >
        {watching ? 'Stop watching' : 'Watch'}
      </button>
      <ErrorMessage error={setWatch.error} />
    </>
  );
}
