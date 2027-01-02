import { quiet } from '../components/styles.js';
import { t } from '../i18n.js';

interface Props {
  itemKey: string;
  onUp: (() => void) | undefined;
  onDown: (() => void) | undefined;
}

/** What dragging does, for the keyboard. */
export function MoveButtons({ itemKey, onUp, onDown }: Props) {
  return (
    <>
      <button
        type="button"
        className={quiet}
        aria-label={t('common.moveUp', { name: itemKey })}
        disabled={!onUp}
        onClick={onUp}
      >
        ↑
      </button>
      <button
        type="button"
        className={quiet}
        aria-label={t('common.moveDown', { name: itemKey })}
        disabled={!onDown}
        onClick={onDown}
      >
        ↓
      </button>
    </>
  );
}
