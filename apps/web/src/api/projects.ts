import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  candidateSchema,
  type CreateProjectInput,
  type CreateSpaceInput,
  memberSchema,
  personSchema,
  type ProjectRole,
  projectSchema,
  spaceSchema,
  type UpdateProjectInput,
} from '@workcharter/shared';
import { z } from 'zod';
import { call, send } from './client.js';

export const useSpaces = () =>
  useQuery({
    queryKey: ['spaces'],
    queryFn: () => call(z.array(spaceSchema), 'GET', '/spaces'),
  });

export const useProjects = () =>
  useQuery({
    queryKey: ['projects'],
    queryFn: () => call(z.array(projectSchema), 'GET', '/projects'),
  });

export const useProject = (key: string) =>
  useQuery({
    queryKey: ['projects', key],
    queryFn: () => call(projectSchema, 'GET', `/projects/${key}`),
  });

export const useMembers = (key: string) =>
  useQuery({
    queryKey: ['projects', key, 'members'],
    queryFn: () => call(z.array(memberSchema), 'GET', `/projects/${key}/members`),
  });

export const useCandidates = (key: string) =>
  useQuery({
    queryKey: ['projects', key, 'candidates'],
    queryFn: () => call(z.array(candidateSchema), 'GET', `/projects/${key}/candidates`),
  });

export const useAssignees = (key: string) =>
  useQuery({
    queryKey: ['projects', key, 'assignees'],
    queryFn: () => call(z.array(personSchema), 'GET', `/projects/${key}/assignees`),
  });

export function useCreateSpace() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateSpaceInput) => call(spaceSchema, 'POST', '/spaces', input),
    onSuccess: () => client.invalidateQueries({ queryKey: ['spaces'] }),
  });
}

function useProjectMutation<Input, Output>(mutationFn: (input: Input) => Promise<Output>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => client.invalidateQueries({ queryKey: ['projects'] }),
  });
}

export const useCreateProject = () =>
  useProjectMutation((input: CreateProjectInput) =>
    call(projectSchema, 'POST', '/projects', input),
  );

export const useUpdateProject = (key: string) =>
  useProjectMutation((changes: UpdateProjectInput) =>
    call(projectSchema, 'PATCH', `/projects/${key}`, changes),
  );

export const useSetMember = (key: string) =>
  useProjectMutation(({ userId, role }: { userId: string; role: ProjectRole }) =>
    send('PUT', `/projects/${key}/members/${userId}`, { role }),
  );

export const useRemoveMember = (key: string) =>
  useProjectMutation((userId: string) => send('DELETE', `/projects/${key}/members/${userId}`));
