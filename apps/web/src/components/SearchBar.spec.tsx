import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { admin, heading, renderApp } from '../test/render.js';

describe('search', () => {
  it('opens with Ctrl+K and links to what it finds', async () => {
    const found = { key: 'WEB-1', title: 'Write the copy', type: 'TASK', projectName: 'Website' };
    renderApp({ me: admin, data: { '/search?q=copy': [found] } });
    await heading('Welcome, Ada');

    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search' }), {
      target: { value: 'copy' },
    });

    const link = await screen.findByRole('link', { name: /Write the copy/ });
    expect(link).toHaveAttribute('href', '/items/WEB-1');
  });

  it('runs a command', async () => {
    renderApp({ me: admin, data: { '/search?q=dark': [] } });
    await heading('Welcome, Ada');

    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    const field = screen.getByRole('searchbox', { name: 'Search' });
    fireEvent.change(field, { target: { value: 'dark' } });
    fireEvent.submit(field);

    expect(localStorage.getItem('theme')).toBe('dark');
    expect(screen.getByRole('combobox', { name: 'Theme' })).toHaveValue('dark');
    localStorage.clear();
  });
});
