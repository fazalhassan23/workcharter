import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  burndownDaySchema,
  type CreateSprintInput,
  sprintSchema,
  type StartSprintInput,
} from '@workcharter/shared';
import { z } from 'zod';
import { call, send } from './client.js';

const sprintList = z.array(sprintSchema);

export const useSprints = (key: string) =>
  useQuery({
    queryKey: ['projects', key, 'sprints'],
    queryFn: () => call(sprintList, 'GET', `/projects/${key}/sprints`),
  });

export const useVelocity = (key: string) =>
  useQuery({
    queryKey: ['projects', key, 'velocity'],
    queryFn: () => call(sprintList, 'GET', `/projects/${key}/velocity`),
  });

export const useBurndown = (key: string, sprintId: string) =>
  useQuery({
    queryKey: ['projects', key, 'burndown', sprintId],
    queryFn: () =>
      call(z.array(burndownDaySchema), 'GET', `/projects/${key}/sprints/${sprintId}/burndown`),
  });

/** Starting and closing sprints moves items too, so both are refreshed. */
function useSprintMutation<Input, Output>(mutationFn: (input: Input) => Promise<Output>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['projects'] }),
        client.invalidateQueries({ queryKey: ['items'] }),
      ]),
  });
}

export const useCreateSprint = (key: string) =>
  useSprintMutation((input: CreateSprintInput) =>
    call(sprintSchema, 'POST', `/projects/${key}/sprints`, input),
  );

export const useStartSprint = (key: string) =>
  useSprintMutation(({ id, ...dates }: StartSprintInput & { id: string }) =>
    call(sprintSchema, 'POST', `/projects/${key}/sprints/${id}/start`, dates),
  );

export const useCloseSprint = (key: string) =>
  useSprintMutation(({ id, moveToSprintId }: { id: string; moveToSprintId: string | null }) =>
    call(sprintSchema, 'POST', `/projects/${key}/sprints/${id}/close`, { moveToSprintId }),
  );

export const useDeleteSprint = (key: string) =>
  useSprintMutation((id: string) => send('DELETE', `/projects/${key}/sprints/${id}`));
