import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App.js';

function renderWithHealth(body: unknown, status = 200) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(body, { status })));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  render(
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>,
  );
}

describe('App', () => {
  it('says the server is running', async () => {
    renderWithHealth({ status: 'ok', database: 'up', version: 'dev' });

    expect(await screen.findByText('The server is running.')).toBeInTheDocument();
  });

  it('says when the database is down', async () => {
    renderWithHealth({ status: 'degraded', database: 'down', version: 'dev' }, 503);

    expect(await screen.findByText('The database is not reachable.')).toBeInTheDocument();
  });
});
