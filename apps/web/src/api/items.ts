import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type CreateItemInput,
  deletedItemSchema,
  itemEventSchema,
  itemRefSchema,
  itemSchema,
  itemSummarySchema,
  type MoveItemInput,
  type UpdateItemInput,
} from '@workcharter/shared';
import { z } from 'zod';
import { call, send } from './client.js';

export const useItems = (projectKey: string) =>
  useQuery({
    queryKey: ['items', 'list', projectKey],
    queryFn: () => call(z.array(itemSummarySchema), 'GET', `/projects/${projectKey}/items`),
  });

export const useItem = (itemKey: string) =>
  useQuery({
    queryKey: ['items', 'one', itemKey],
    queryFn: () => call(itemSchema, 'GET', `/items/${itemKey}`),
  });

export const useEpics = (projectKey: string) =>
  useQuery({
    queryKey: ['items', 'epics', projectKey],
    queryFn: () => call(z.array(itemRefSchema), 'GET', `/projects/${projectKey}/epics`),
  });

export const useDeletedItems = (projectKey: string) =>
  useQuery({
    queryKey: ['items', 'deleted', projectKey],
    queryFn: () => call(z.array(deletedItemSchema), 'GET', `/projects/${projectKey}/deleted-items`),
  });

export const useHistory = (itemKey: string) =>
  useQuery({
    queryKey: ['items', 'history', itemKey],
    queryFn: () => call(z.array(itemEventSchema), 'GET', `/items/${itemKey}/history`),
  });

/** One change can show up in lists, parents and history, so all item data is refreshed. */
function useItemMutation<Input, Output>(mutationFn: (input: Input) => Promise<Output>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['items'] });
    },
  });
}

export const useCreateItem = (projectKey: string) =>
  useItemMutation((input: CreateItemInput) =>
    call(itemSchema, 'POST', `/projects/${projectKey}/items`, input),
  );

export function useUpdateItem() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ key, changes }: { key: string; changes: UpdateItemInput }) =>
      call(itemSchema, 'PATCH', `/items/${key}`, changes),
    onSuccess: (item) => {
      client.setQueryData(['items', 'one', item.key], item);
      void client.invalidateQueries({ queryKey: ['items'] });
    },
  });
}

export function useDeleteItem() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (key: string) => send('DELETE', `/items/${key}`),
    onSuccess: (_, key) => {
      // asking for the deleted item again would only get "not found"
      void client.invalidateQueries({
        queryKey: ['items'],
        predicate: ({ queryKey }) => queryKey[2] !== key,
      });
      client.removeQueries({ queryKey: ['items', 'one', key] });
      client.removeQueries({ queryKey: ['items', 'history', key] });
    },
  });
}

export const useRestoreItem = () =>
  useItemMutation((key: string) => call(itemSchema, 'POST', `/items/${key}/restore`));

export const useMoveItem = () =>
  useItemMutation(({ key, ...move }: MoveItemInput & { key: string }) =>
    send('POST', `/items/${key}/move`, move),
  );
