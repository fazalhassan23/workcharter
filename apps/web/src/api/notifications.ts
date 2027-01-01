import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationSchema, personSchema, watchSchema } from '@workcharter/shared';
import { z } from 'zod';
import { call, send } from './client.js';

export const useNotifications = () =>
  useQuery({
    queryKey: ['notifications'],
    queryFn: () => call(z.array(notificationSchema), 'GET', '/notifications'),
    refetchInterval: 30_000,
  });

/** Marks one as read, or all of them when no id is given. */
export function useMarkRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id?: string) =>
      send('POST', id ? `/notifications/${id}/read` : '/notifications/read'),
    onSuccess: () => client.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

export const useWatch = (itemKey: string) =>
  useQuery({
    queryKey: ['items', 'watch', itemKey],
    queryFn: () => call(watchSchema, 'GET', `/items/${itemKey}/watch`),
  });

export function useSetWatch(itemKey: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (watching: boolean) =>
      call(watchSchema, watching ? 'PUT' : 'DELETE', `/items/${itemKey}/watch`),
    onSuccess: (watch) => client.setQueryData(['items', 'watch', itemKey], watch),
  });
}

export const useMentionable = (itemKey: string) =>
  useQuery({
    queryKey: ['items', 'mentionable', itemKey],
    queryFn: () => call(z.array(personSchema), 'GET', `/items/${itemKey}/mentionable`),
  });
