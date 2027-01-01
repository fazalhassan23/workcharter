import { type APIRequestContext, expect } from '@playwright/test';

export const admin = { name: 'Ada', email: 'ada@example.com', password: 'a long enough password' };

/** Sends a change as the signed-in user, the way the web app does. */
export async function post<T>(request: APIRequestContext, path: string, data: unknown): Promise<T> {
  const response = await request.post(`/api/v1${path}`, { data });
  expect(response.ok(), `${path}: ${response.status()} ${await response.text()}`).toBe(true);
  const body: T = await response.json();
  return body;
}

interface NewProject {
  key: string;
  name: string;
  visibility: 'ORGANISATION' | 'PRIVATE';
}

export async function createProject(request: APIRequestContext, project: NewProject) {
  const space = await post<{ id: string }>(request, '/spaces', { name: `${project.name} team` });
  await post(request, '/projects', { ...project, spaceId: space.id, template: 'SCRUM' });
}
