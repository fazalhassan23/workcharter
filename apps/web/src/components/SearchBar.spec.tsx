import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { admin, heading, renderApp } from '../test/render.js';

describe('search', () => {
  it('opens with Ctrl+K and links to what it finds', async () => {
    // jsdom has the dialog element but cannot open it
    HTMLDialogElement.prototype.showModal = vi.fn<() => void>(function open(
      this: HTMLDialogElement,
    ) {
      this.open = true;
    });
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
});
