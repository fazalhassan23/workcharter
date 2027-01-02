import type { ChangeEvent } from 'react';
import { useAddAttachment, useAttachments, useDeleteAttachment } from '../api/comments.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { secondaryButton } from '../components/styles.js';
import { t } from '../i18n.js';

function readableSize(bytes: number): string {
  if (bytes < 1024) return t('attachments.bytes', { size: bytes });
  if (bytes < 1024 * 1024) return t('attachments.kilobytes', { size: Math.round(bytes / 1024) });
  return t('attachments.megabytes', { size: (bytes / 1024 / 1024).toFixed(1) });
}

export function Attachments({ itemKey, canEdit }: { itemKey: string; canEdit: boolean }) {
  const attachments = useAttachments(itemKey);
  const add = useAddAttachment(itemKey);
  const remove = useDeleteAttachment(itemKey);

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) add.mutate(file);
    // so that choosing the same file again is noticed
    event.target.value = '';
  }

  return (
    <section className="mt-8">
      <h2 className="text-lg font-medium">{t('attachments.heading')}</h2>
      <ErrorMessage error={attachments.error ?? add.error ?? remove.error} />
      <ul>
        {attachments.data?.map((file) => (
          <li key={file.id} className="flex flex-wrap items-center gap-2 py-1">
            <a
              href={`/api/v1/items/${itemKey}/attachments/${file.id}`}
              download
              className="rounded underline"
            >
              {file.name}
            </a>
            <span className="text-sm text-muted">
              {t('attachments.addedBy', {
                size: readableSize(file.size),
                name: file.uploadedBy.name,
              })}
            </span>
            {canEdit && (
              <button
                type="button"
                className={secondaryButton}
                onClick={() => {
                  if (window.confirm(t('attachments.confirmDelete', { name: file.name })))
                    remove.mutate(file.id);
                }}
              >
                {t('common.delete')}
                <span className="sr-only"> {file.name}</span>
              </button>
            )}
          </li>
        ))}
      </ul>
      {canEdit && (
        <label className="mt-2 block text-sm">
          <span className="block font-medium">{t('attachments.add')}</span>
          <input type="file" onChange={choose} disabled={add.isPending} />
        </label>
      )}
      <output className="block text-sm">{add.isPending && t('attachments.uploading')}</output>
    </section>
  );
}
