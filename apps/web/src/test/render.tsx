import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import type { User } from '@workcharter/shared';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { vi } from 'vitest';
import { App } from '../App.js';

export const admin: User = {
  id: '1',
  name: 'Ada',
  email: 'ada@example.com',
  role: 'ADMIN',
  active: true,
  mustChangePassword: false,
};

interface Server {
  setupRequired?: boolean;
  me?: User;
  /** Bodies to answer with, by path below `/api/v1`, or by method and path. */
  data?: Record<string, unknown>;
}

/** Renders the app against a stand-in for the API. */
export function renderApp({ setupRequired = false, me, data = {} }: Server, path = '/') {
  const answers: Record<string, unknown> = {
    '/setup/status': { required: setupRequired, organisationName: 'Acme' },
    '/users': [admin],
    '/spaces': [],
    '/projects': [],
    '/my-work': [],
    ...data,
  };
  const answer = (url: string, method = 'GET') => {
    const route = url.replace('/api/v1', '');
    if (route === '/auth/logout') return new Response(null, { status: 204 });
    const byMethod = `${method} ${route}`;
    if (byMethod in answers) return Response.json(answers[byMethod]);
    if (route in answers) return Response.json(answers[route]);
    if (route === '/auth/me' && me) return Response.json(me);
    return Response.json({ message: 'Sign in' }, { status: 401 });
  };
  const fetch = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>((url, init) =>
    Promise.resolve(answer(url, init?.method)),
  );
  vi.stubGlobal('fetch', fetch);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  const router = createMemoryRouter([{ path: '*', element: <App /> }], {
    initialEntries: [path],
  });

  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return fetch;
}

export const heading = (name: string) => screen.findByRole('heading', { level: 1, name });
