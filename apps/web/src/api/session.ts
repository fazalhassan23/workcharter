import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type ChangePasswordInput,
  type SetupInput,
  setupStatusSchema,
  type SignInInput,
  userSchema,
} from '@workcharter/shared';
import { ApiError, call, send } from './client.js';

const SETUP_KEY = ['setup'];
const ME_KEY = ['me'];

export const useSetupStatus = () =>
  useQuery({
    queryKey: SETUP_KEY,
    queryFn: () => call(setupStatusSchema, 'GET', '/setup/status'),
  });

/** The signed-in user, or null. */
export const useMe = () =>
  useQuery({
    queryKey: ME_KEY,
    queryFn: async () => {
      try {
        return await call(userSchema, 'GET', '/auth/me');
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
  });

export function useSetup() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: SetupInput) => call(userSchema, 'POST', '/setup', input),
    onSuccess: async (admin) => {
      client.setQueryData(ME_KEY, admin);
      await client.invalidateQueries({ queryKey: SETUP_KEY });
    },
  });
}

export function useSignIn() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: SignInInput) => call(userSchema, 'POST', '/auth/login', input),
    onSuccess: (user) => client.setQueryData(ME_KEY, user),
  });
}

export function forgetSession(client: QueryClient) {
  client.setQueryData(ME_KEY, null);
  // Drop everything else the signed-out user could see. The two queries that stay
  // are on screen, and removing them would leave the page showing the old answer.
  const keep: unknown[] = [SETUP_KEY[0], ME_KEY[0]];
  client.removeQueries({ predicate: ({ queryKey }) => !keep.includes(queryKey[0]) });
}

export function useSignOut() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => send('POST', '/auth/logout'),
    onSuccess: () => forgetSession(client),
  });
}

export function useChangePassword() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: ChangePasswordInput) =>
      call(userSchema, 'POST', '/auth/change-password', input),
    onSuccess: (user) => client.setQueryData(ME_KEY, user),
  });
}
