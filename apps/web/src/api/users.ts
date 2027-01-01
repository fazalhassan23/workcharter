import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type CreateUserInput,
  issuedPasswordSchema,
  type UpdateUserInput,
  userSchema,
} from '@workcharter/shared';
import { z } from 'zod';
import { call } from './client.js';

const USERS_KEY = ['users'];

export const useUsers = () =>
  useQuery({
    queryKey: USERS_KEY,
    queryFn: () => call(z.array(userSchema), 'GET', '/users'),
  });

function useUserMutation<Input, Output>(mutationFn: (input: Input) => Promise<Output>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => client.invalidateQueries({ queryKey: USERS_KEY }),
  });
}

export const useCreateUser = () =>
  useUserMutation((input: CreateUserInput) => call(issuedPasswordSchema, 'POST', '/users', input));

export const useUpdateUser = () =>
  useUserMutation(({ id, ...changes }: UpdateUserInput & { id: string }) =>
    call(userSchema, 'PATCH', `/users/${id}`, changes),
  );

export const useResetPassword = () =>
  useUserMutation((id: string) =>
    call(issuedPasswordSchema, 'POST', `/users/${id}/reset-password`),
  );
