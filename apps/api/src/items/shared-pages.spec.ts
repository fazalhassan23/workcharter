import type { ItemPage } from '@workcharter/shared';
import { describe, expect, it, vi } from 'vitest';
import { SharedPages } from './shared-pages.js';

const page: ItemPage = { items: [], next: null };
const reader = () => vi.fn<() => Promise<ItemPage>>(() => Promise.resolve(page));

describe('SharedPages', () => {
  it('reads once for everyone who asks while it is being read', async () => {
    const pages = new SharedPages();
    const load = reader();

    await Promise.all([pages.read('WEB', '', load), pages.read('WEB', '', load)]);

    expect(load).toHaveBeenCalledTimes(1);
  });

  it('keeps nothing once a page has been read', async () => {
    const pages = new SharedPages();
    const load = reader();

    await pages.read('WEB', '', load);
    await pages.read('WEB', '', load);

    expect(load).toHaveBeenCalledTimes(2);
  });

  it('reads again after a change, only for the project that changed', async () => {
    const pages = new SharedPages();
    const web = reader();
    const app = reader();

    const before = [pages.read('WEB', '', web), pages.read('APP', '', app)];
    pages.forget('WEB');
    await Promise.all([...before, pages.read('WEB', '', web), pages.read('APP', '', app)]);

    expect(web).toHaveBeenCalledTimes(2);
    expect(app).toHaveBeenCalledTimes(1);
  });

  it('does not pass a failure on to those who ask later', async () => {
    const pages = new SharedPages();

    await expect(pages.read('WEB', '', () => Promise.reject(new Error('down')))).rejects.toThrow(
      'down',
    );

    await expect(pages.read('WEB', '', reader())).resolves.toBe(page);
  });
});
