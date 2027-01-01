import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type CreateItemInput,
  deletedItemSchema,
  historyPageSchema,
  itemPageSchema,
  itemRefSchema,
  itemSchema,
  type MoveItemInput,
  type UpdateItemInput,
} from '@workcharter/shared';
import { useEffect, useMemo } from 'react';
import { z } from 'zod';
import { call, send } from './client.js';

/**
 * Every item of a project in manual order. The first page is shown as soon as it arrives
 * and the rest follow, because filtering and grouping need all of them.
 */
export function useItems(projectKey: string) {
  const query = useInfiniteQuery({
    queryKey: ['items', 'list', projectKey],
    queryFn: ({ pageParam }) =>
      call(
        itemPageSchema,
        'GET',
        `/projects/${projectKey}/items${pageParam ? `?after=${pageParam}` : ''}`,
      ),
    initialPageParam: '',
    getNextPageParam: (last) => last.next,
  });
  const { data: pages, hasNextPage, isFetching, fetchNextPage, error } = query;

  useEffect(() => {
    if (hasNextPage && !isFetching && !error) void fetchNextPage();
  }, [hasNextPage, isFetching, error, fetchNextPage]);

  const data = useMemo(() => {
    // an item moved while pages were loading can turn up in two of them
    const items = pages?.pages.flatMap((page) => page.items);
    return items && [...new Map(items.map((item) => [item.key, item])).values()];
  }, [pages]);

  return { data, error, isPending: query.isPending, loadingMore: hasNextPage };
}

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
  useInfiniteQuery({
    queryKey: ['items', 'history', itemKey],
    queryFn: ({ pageParam }) =>
      call(
        historyPageSchema,
        'GET',
        `/items/${itemKey}/history${pageParam ? `?before=${pageParam}` : ''}`,
      ),
    initialPageParam: '',
    getNextPageParam: (last) => last.next,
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
