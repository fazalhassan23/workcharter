import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { attachmentSchema, commentSchema } from '@workcharter/shared';
import { z } from 'zod';
import { call, send, upload } from './client.js';

export const useComments = (itemKey: string) =>
  useQuery({
    queryKey: ['items', 'comments', itemKey],
    queryFn: () => call(z.array(commentSchema), 'GET', `/items/${itemKey}/comments`),
  });

export const useAttachments = (itemKey: string) =>
  useQuery({
    queryKey: ['items', 'attachments', itemKey],
    queryFn: () => call(z.array(attachmentSchema), 'GET', `/items/${itemKey}/attachments`),
  });

function useItemMutation<Input, Output>(mutationFn: (input: Input) => Promise<Output>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => client.invalidateQueries({ queryKey: ['items'] }),
  });
}

export const useAddComment = (itemKey: string) =>
  useItemMutation((body: string) =>
    call(commentSchema, 'POST', `/items/${itemKey}/comments`, { body }),
  );

export const useEditComment = (itemKey: string) =>
  useItemMutation(({ id, body }: { id: string; body: string }) =>
    call(commentSchema, 'PATCH', `/items/${itemKey}/comments/${id}`, { body }),
  );

export const useDeleteComment = (itemKey: string) =>
  useItemMutation((id: string) => send('DELETE', `/items/${itemKey}/comments/${id}`));

export const useAddAttachment = (itemKey: string) =>
  useItemMutation((file: File) =>
    upload(`/items/${itemKey}/attachments?name=${encodeURIComponent(file.name)}`, file),
  );

export const useDeleteAttachment = (itemKey: string) =>
  useItemMutation((id: string) => send('DELETE', `/items/${itemKey}/attachments/${id}`));
