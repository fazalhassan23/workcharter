import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { admin, heading, renderApp } from './test/render.js';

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
