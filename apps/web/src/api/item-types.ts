import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  builtInTypeSchema,
  type CreateTypeInput,
  customTypeSchema,
  type ItemType,
} from '@workcharter/shared';
import { z } from 'zod';
import { typeName } from '../pages/labels.js';
import { call, send } from './client.js';

const TYPES_KEY = ['item-types'];

export const useCustomTypes = () =>
  useQuery({
    queryKey: TYPES_KEY,
    queryFn: () => call(z.array(customTypeSchema), 'GET', '/item-types'),
  });

/** Every type an item can have, built in first. */
export function useItemTypes(): { value: ItemType; label: string }[] {
  const added = useCustomTypes().data ?? [];
  return [...builtInTypeSchema.options, ...added.map(({ name }) => name)].map((value) => ({
    value,
    label: typeName(value),
  }));
}

function useTypeMutation<Input, Output>(mutationFn: (input: Input) => Promise<Output>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => client.invalidateQueries({ queryKey: TYPES_KEY }),
  });
}

export const useCreateType = () =>
  useTypeMutation((input: CreateTypeInput) => call(customTypeSchema, 'POST', '/item-types', input));

export const useDeleteType = () =>
  useTypeMutation((id: string) => send('DELETE', `/item-types/${id}`));
