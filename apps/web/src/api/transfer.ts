import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type ImportInput, importResultSchema } from '@workcharter/shared';
import { call } from './client.js';

export function useImport(key: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: ImportInput) =>
      call(importResultSchema, 'POST', `/projects/${key}/import`, input),
    onSuccess: () => client.invalidateQueries({ queryKey: ['items'] }),
  });
}
