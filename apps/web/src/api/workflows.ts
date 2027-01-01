import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type CreateFieldInput,
  type CreateStatusInput,
  fieldSchema,
  statusSchema,
  type UpdateFieldInput,
  type UpdateStatusInput,
  type Workflow,
  workflowSchema,
} from '@workcharter/shared';
import { call, send } from './client.js';

export const useWorkflow = (key: string) =>
  useQuery({
    queryKey: ['projects', key, 'workflow'],
    queryFn: () => call(workflowSchema, 'GET', `/projects/${key}/workflow`),
  });

/** Statuses and fields show up on projects and items alike, so both are refreshed. */
function useSetupMutation<Input, Output>(mutationFn: (input: Input) => Promise<Output>) {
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

export const useSaveWorkflow = (key: string) =>
  useSetupMutation((workflow: Workflow) =>
    call(workflowSchema, 'PUT', `/projects/${key}/workflow`, workflow),
  );

export const useCreateStatus = (key: string) =>
  useSetupMutation((input: CreateStatusInput) =>
    call(statusSchema, 'POST', `/projects/${key}/statuses`, input),
  );

export const useUpdateStatus = (key: string) =>
  useSetupMutation(({ id, ...changes }: UpdateStatusInput & { id: string }) =>
    call(statusSchema, 'PATCH', `/projects/${key}/statuses/${id}`, changes),
  );

export const useDeleteStatus = (key: string) =>
  useSetupMutation(({ id, replacementId }: { id: string; replacementId: string }) =>
    send('DELETE', `/projects/${key}/statuses/${id}?replacementId=${replacementId}`),
  );

export const useCreateField = (key: string) =>
  useSetupMutation((input: CreateFieldInput) =>
    call(fieldSchema, 'POST', `/projects/${key}/fields`, input),
  );

export const useUpdateField = (key: string) =>
  useSetupMutation(({ id, ...changes }: UpdateFieldInput & { id: string }) =>
    call(fieldSchema, 'PATCH', `/projects/${key}/fields/${id}`, changes),
  );

export const useDeleteField = (key: string) =>
  useSetupMutation((id: string) => send('DELETE', `/projects/${key}/fields/${id}`));
