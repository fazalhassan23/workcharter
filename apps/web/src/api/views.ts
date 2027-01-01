import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type CreateViewInput, savedViewSchema } from '@workcharter/shared';
import { z } from 'zod';
import { call, send } from './client.js';

export const useViews = (key: string) =>
  useQuery({
    queryKey: ['projects', key, 'views'],
    queryFn: () => call(z.array(savedViewSchema), 'GET', `/projects/${key}/views`),
  });

function useViewMutation<Input, Output>(
  key: string,
  mutationFn: (input: Input) => Promise<Output>,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => client.invalidateQueries({ queryKey: ['projects', key, 'views'] }),
  });
}

export const useCreateView = (key: string) =>
  useViewMutation(key, (input: CreateViewInput) =>
    call(savedViewSchema, 'POST', `/projects/${key}/views`, input),
  );

export const useDeleteView = (key: string) =>
  useViewMutation(key, (id: string) => send('DELETE', `/projects/${key}/views/${id}`));
