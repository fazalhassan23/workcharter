import { useQuery } from '@tanstack/react-query';
import { myItemSchema } from '@workcharter/shared';
import { z } from 'zod';
import { call } from '../api/client.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { ItemLink } from '../components/ItemLink.js';
import { PRIORITY_NAMES, typeName } from './labels.js';
import { t } from '../i18n.js';

// the day where the person is, written the way due dates are
const today = () => new Date().toLocaleDateString('en-CA');

export function MyWork() {
  const work = useQuery({
    // under "items", so that any change to an item fetches it again
    queryKey: ['items', 'mine'],
    queryFn: () => call(z.array(myItemSchema), 'GET', '/my-work'),
  });

  return (
    <section className="mt-6">
      <h2 className="text-lg font-medium">{t('myWork.heading')}</h2>
      <ErrorMessage error={work.error} />
      {work.data?.length === 0 && <p className="text-muted">{t('myWork.empty')}</p>}
      {work.data && work.data.length > 0 && (
        <ul className="mt-2 divide-y divide-line rounded-lg border border-line bg-surface">
          {work.data.map((item) => (
            <li key={item.key} className="px-3 py-2">
              <ItemLink itemKey={item.key} className="rounded font-medium hover:underline">
                {item.title}
              </ItemLink>
              <p className="text-sm text-muted">
                {[
                  item.key,
                  typeName(item.type),
                  item.projectName,
                  item.statusName,
                  t('myWork.priority', { priority: PRIORITY_NAMES[item.priority] }),
                ].join(' · ')}
                {item.dueDate && (
                  <span className={item.dueDate < today() ? 'font-medium text-danger' : ''}>
                    {' · '}
                    {t(item.dueDate < today() ? 'myWork.overdue' : 'myWork.due', {
                      date: item.dueDate,
                    })}
                  </span>
                )}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
