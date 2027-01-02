import { useSetWatch, useWatch } from '../api/notifications.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { secondaryButton } from '../components/styles.js';
import { t } from '../i18n.js';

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
        {watching ? t('item.stopWatching') : t('item.watch')}
      </button>
      <ErrorMessage error={setWatch.error} />
    </>
  );
}
