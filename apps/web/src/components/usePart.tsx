import { useState } from 'react';
import { secondaryButton } from './styles.js';
import { t } from '../i18n.js';

/** Draws a long list a part at a time, which keeps a big project quick to use. */
export function usePart<T>(all: T[], size: number) {
  const [limit, setLimit] = useState(size);
  const hidden = all.length - limit;

  return {
    part: hidden > 0 ? all.slice(0, limit) : all,
    more: hidden > 0 && (
      <button
        type="button"
        className={`${secondaryButton} mt-2`}
        onClick={() => setLimit(limit + size)}
      >
        {t('list.showMore', { count: hidden })}
      </button>
    ),
  };
}
