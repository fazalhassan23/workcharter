import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import type { User } from '@workcharter/shared';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App.js';

const admin: User = {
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
}

/** Renders the app against a stand-in for the API. */
function renderApp({ setupRequired = false, me }: Server, path = '/') {
  const answer = (url: string) => {
    if (url === '/api/v1/setup/status') {
      return Response.json({ required: setupRequired, organisationName: 'Acme' });
    }
    if (url === '/api/v1/auth/logout') return new Response(null, { status: 204 });
    if (url === '/api/v1/users') return Response.json([admin]);
    return me ? Response.json(me) : Response.json({ message: 'Sign in' }, { status: 401 });
  };
  const fetch = vi.fn<(url: string) => Promise<Response>>((url) => Promise.resolve(answer(url)));
  vi.stubGlobal('fetch', fetch);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return fetch;
}

const heading = (name: string) => screen.findByRole('heading', { level: 1, name });

describe('App', () => {
  it('opens setup on a new installation', async () => {
    renderApp({ setupRequired: true });

    expect(await heading('Set up WorkCharter')).toBeInTheDocument();
  });

  it('asks visitors to sign in', async () => {
    renderApp({}, '/people');

    expect(await heading('Sign in to WorkCharter')).toBeInTheDocument();
  });

  it('shows what is wrong with a form without calling the server', async () => {
    const fetch = renderApp({ setupRequired: true });
    await heading('Set up WorkCharter');
    const requests = fetch.mock.calls.length;

    fireEvent.click(screen.getByRole('button', { name: 'Finish setup' }));

    expect(await screen.findByText('Enter the setup code')).toBeInTheDocument();
    expect(screen.getByLabelText('Setup code')).toHaveAttribute('aria-invalid', 'true');
    expect(fetch).toHaveBeenCalledTimes(requests);
  });

  it('holds back everything until a temporary password is replaced', async () => {
    renderApp({ me: { ...admin, mustChangePassword: true } }, '/people');

    expect(await heading('Change your password')).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('lets admins manage people', async () => {
    renderApp({ me: admin }, '/people');

    expect(await heading('People')).toBeInTheDocument();
    expect(await screen.findByText(admin.email)).toBeInTheDocument();
  });

  it('returns to sign-in after signing out', async () => {
    renderApp({ me: admin });
    await heading('Welcome, Ada');

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(await heading('Sign in to WorkCharter')).toBeInTheDocument();
  });

  it('keeps other roles away from account management', async () => {
    renderApp({ me: { ...admin, role: 'MEMBER' } }, '/people');

    expect(await heading('Welcome, Ada')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'People' })).not.toBeInTheDocument();
  });
});
