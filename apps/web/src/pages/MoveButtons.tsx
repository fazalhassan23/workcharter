import { quiet } from '../components/styles.js';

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
        aria-label={`Move ${itemKey} up`}
        disabled={!onUp}
        onClick={onUp}
      >
        ↑
      </button>
      <button
        type="button"
        className={quiet}
        aria-label={`Move ${itemKey} down`}
        disabled={!onDown}
        onClick={onDown}
      >
        ↓
      </button>
    </>
  );
}
