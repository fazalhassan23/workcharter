import { useTitle } from '../components/useTitle.js';
import type { Item, Project } from '@workcharter/shared';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ApiError } from '../api/client.js';
import { useDeleteItem, useItem, useUpdateItem } from '../api/items.js';
import { useLiveUpdates } from '../api/live.js';
import { useProject } from '../api/projects.js';
import { ItemLink } from '../components/ItemLink.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { useBackground } from '../components/panel.js';
import { Attachments } from './Attachments.js';
import { Comments } from './Comments.js';
import { secondaryButton } from '../components/styles.js';
import { ItemForm } from './ItemForm.js';
import { ItemHistory } from './ItemHistory.js';
import { ItemList } from './ItemList.js';
import { QuickAdd } from './QuickAdd.js';
import { WatchButton } from './WatchButton.js';
import { t } from '../i18n.js';

export function ItemPage() {
  const { itemKey = '' } = useParams();
  const projectKey = itemKey.split('-')[0] ?? '';
  const item = useItem(itemKey);
  const project = useProject(projectKey);
  useLiveUpdates(projectKey);
  const error = item.error ?? project.error;

  if (error) return <ErrorMessage error={error} />;
  if (!item.data || !project.data) return <p>{t('common.loading')}</p>;

  // a new item starts with fresh fields and messages
  return <ItemDetails key={item.data.key} item={item.data} project={project.data} />;
}

function ItemDetails({ item, project }: { item: Item; project: Project }) {
  const updateItem = useUpdateItem();
  const deleteItem = useDeleteItem();
  const navigate = useNavigate();
  // in the panel, deleting goes back to the page the item was opened from
  const background = useBackground();
  // counts up to refill the form with what the server now holds
  const [filled, setFilled] = useState(0);
  const refill = () => setFilled((count) => count + 1);

  const isSubItem = item.parent !== null && item.parent.type !== 'EPIC';
  const conflict = updateItem.error instanceof ApiError && updateItem.error.status === 409;
  useTitle(`${item.key} ${item.title}`);
  const childName = item.type === 'EPIC' ? t('item.inEpic') : t('item.subItems');

  function remove() {
    const question =
      item.type !== 'EPIC' && item.children.total > 0
        ? t('item.confirmDeleteWithSubItems', { key: item.key })
        : t('item.confirmDelete', { key: item.key });
    if (!window.confirm(question)) return;
    const back = background
      ? `${background.pathname}${background.search}`
      : `/projects/${project.key}`;
    deleteItem.mutate(item.key, { onSuccess: () => navigate(back) });
  }

  return (
    <>
      <p className="text-sm text-muted">
        <Link to={`/projects/${project.key}`} className="rounded hover:underline">
          {project.name}
        </Link>
        {item.parent && (
          <>
            {' / '}
            <ItemLink itemKey={item.parent.key} className="rounded hover:underline">
              {item.parent.title}
            </ItemLink>
          </>
        )}
      </p>
      <h1 className="text-2xl font-semibold">
        {item.key} {item.title}
      </h1>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <p className="text-sm text-muted">{t('item.reportedBy', { name: item.reporter.name })}</p>
        <WatchButton itemKey={item.key} />
      </div>

      {conflict && (
        <button
          type="button"
          className={`${secondaryButton} mb-3`}
          onClick={() => {
            updateItem.reset();
            refill();
          }}
        >
          {t('item.discardAndReload')}
        </button>
      )}
      <ItemForm
        key={filled}
        item={item}
        project={project}
        updateItem={updateItem}
        onSaved={refill}
      />
      <output className="mt-2 block text-sm text-success">
        {updateItem.isSuccess && t('common.saved')}
      </output>

      {!isSubItem && (
        <section className="mt-8">
          <h2 className="text-lg font-medium">{childName}</h2>
          {item.children.total > 0 && (
            <p className="text-sm text-muted">
              {t('list.done', { done: item.children.done, total: item.children.total })}
            </p>
          )}
          <ItemList items={item.childItems} project={project} />
          {project.canEdit && (
            <div className="mt-3">
              <QuickAdd
                projectKey={project.key}
                parentKey={item.key}
                withoutEpics
                label={item.type === 'EPIC' ? t('item.newInEpic') : t('item.newSubItem')}
              />
            </div>
          )}
        </section>
      )}

      <Attachments itemKey={item.key} canEdit={project.canEdit} />
      <Comments itemKey={item.key} />
      <ItemHistory itemKey={item.key} />

      {project.canEdit && (
        <div className="mt-8">
          <ErrorMessage error={deleteItem.error} />
          <button
            type="button"
            className={secondaryButton}
            onClick={remove}
            disabled={deleteItem.isPending}
          >
            {t('item.delete')}
          </button>
        </div>
      )}
    </>
  );
}
