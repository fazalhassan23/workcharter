import type { ChangeEvent } from 'react';
import { useAddAttachment, useAttachments, useDeleteAttachment } from '../api/comments.js';
import { ErrorMessage } from '../components/ErrorMessage.js';
import { secondaryButton } from '../components/styles.js';

function readableSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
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
      <h2 className="text-lg font-medium">Attachments</h2>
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
            <span className="text-sm text-gray-600">
              {readableSize(file.size)}, added by {file.uploadedBy.name}
            </span>
            {canEdit && (
              <button
                type="button"
                className={secondaryButton}
                onClick={() => {
                  if (window.confirm(`Delete ${file.name}?`)) remove.mutate(file.id);
                }}
              >
                Delete<span className="sr-only"> {file.name}</span>
              </button>
            )}
          </li>
        ))}
      </ul>
      {canEdit && (
        <label className="mt-2 block text-sm">
          <span className="block font-medium">Add a file</span>
          <input type="file" onChange={choose} disabled={add.isPending} />
        </label>
      )}
      <output className="block text-sm">{add.isPending && 'Uploading…'}</output>
    </section>
  );
}
