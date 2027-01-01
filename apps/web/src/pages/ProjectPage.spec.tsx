import { fireEvent, screen, waitFor } from '@testing-library/react';
import type { Item, Project } from '@workcharter/shared';
import { describe, expect, it, vi } from 'vitest';
import { admin, heading, renderApp } from '../test/render.js';

const project: Project = {
  key: 'WEB',
  name: 'Website',
  visibility: 'ORGANISATION',
  template: 'SIMPLE',
  space: { id: 's1', name: 'Marketing' },
  statuses: [{ id: '7f1c1a52-2d0e-4a55-9a53-0d4c5b0e8a11', name: 'To do', category: 'TODO' }],
  fields: [],
  canEdit: true,
  canManage: true,
};

const item: Item = {
  key: 'WEB-1',
  title: 'Write the copy',
  type: 'TASK',
  statusId: '7f1c1a52-2d0e-4a55-9a53-0d4c5b0e8a11',
  priority: 'MEDIUM',
  assignees: [],
  dueDate: null,
  parent: null,
  children: { done: 0, total: 0 },
  description: 'Keep it short',
  descriptionVersion: 3,
  startDate: null,
  labels: [],
  points: null,
  sprintId: null,
  reporter: { id: '1', name: 'Ada' },
  custom: {},
  fieldPeople: [],
  childItems: [],
};

const data = {
  '/projects/WEB': project,
  '/projects/WEB/items': { items: [item], next: null },
  '/projects/WEB/views': [],
  '/projects/WEB/sprints': [],
  '/items/WEB-1/comments': [],
  '/items/WEB-1/watch': { watching: false },
  '/items/WEB-1/mentionable': [],
  '/notifications': [],
  '/items/WEB-1/attachments': [],
  '/projects/WEB/deleted-items': [],
  '/projects/WEB/assignees': [],
  '/projects/WEB/epics': [],
  '/items/WEB-1': item,
  '/items/WEB-1/history': { events: [], next: null },
};

const sent = (fetch: ReturnType<typeof renderApp>, method: string) =>
  fetch.mock.calls.flatMap(([url, init]) =>
    init?.method === method && typeof init.body === 'string'
      ? [{ url, body: JSON.parse(init.body) as unknown }]
      : [],
  );

describe('project and item pages', () => {
  it('creates an item from its title', async () => {
    const fetch = renderApp({ me: admin, data }, '/projects/WEB');
    await heading('Website');

    const title = screen.getByRole('textbox', { name: 'New item title' });
    fireEvent.change(title, { target: { value: 'Draft the home page' } });
    fireEvent.submit(title);

    await waitFor(() =>
      expect(sent(fetch, 'POST')).toEqual([
        { url: '/api/v1/projects/WEB/items', body: { title: 'Draft the home page', type: 'TASK' } },
      ]),
    );
  });

  it('links to an item it has just added, which may be far down the list', async () => {
    const added = { ...item, key: 'WEB-2', title: 'Draft the home page' };
    renderApp({ me: admin, data: { ...data, 'POST /projects/WEB/items': added } }, '/projects/WEB');
    await heading('Website');

    const title = screen.getByRole('textbox', { name: 'New item title' });
    fireEvent.change(title, { target: { value: added.title } });
    fireEvent.submit(title);

    const link = await screen.findByRole('link', { name: 'WEB-2: Draft the home page' });
    expect(link.getAttribute('href')).toBe('/items/WEB-2');
  });

  it('offers guests nothing to change', async () => {
    const guest = { ...project, canEdit: false, canManage: false };
    renderApp(
      { me: { ...admin, role: 'GUEST' }, data: { ...data, '/projects/WEB': guest } },
      '/projects/WEB',
    );
    await heading('Website');

    expect(await screen.findByRole('link', { name: 'Write the copy' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'New item title' })).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Status of WEB-1' })).toBeDisabled();
  });

  it('sends a custom value in the type of its field', async () => {
    const cost = { id: '2b1c7a10-8f2e-4a8d-9d6b-6a1f3c9b7e21', name: 'Cost' };
    const fields = [{ ...cost, type: 'NUMBER', options: [] }];
    const fetch = renderApp(
      { me: admin, data: { ...data, '/projects/WEB': { ...project, fields } } },
      '/items/WEB-1',
    );
    await heading('WEB-1 Write the copy');

    fireEvent.change(screen.getByLabelText('Cost'), { target: { value: '12.5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(sent(fetch, 'PATCH').map(({ body }) => body)).toEqual([
        { custom: { [cost.id]: 12.5 } },
      ]),
    );
  });

  it('lists unfinished work that is in no sprint as the backlog', async () => {
    renderApp({ me: admin, data }, '/projects/WEB/sprints');
    await heading('Backlog and sprints');

    expect(screen.getByRole('link', { name: 'Write the copy' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Sprint of WEB-1' })).toHaveValue('');
  });

  it('fetches the pages after the first without being asked', async () => {
    const later = { ...item, key: 'WEB-2', title: 'Write the footer' };
    renderApp(
      {
        me: admin,
        data: {
          ...data,
          '/projects/WEB/items': { items: [item], next: 'WEB-1' },
          '/projects/WEB/items?after=WEB-1': { items: [later], next: null },
        },
      },
      '/projects/WEB',
    );

    expect(await screen.findByRole('link', { name: 'Write the footer' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Write the copy' })).toBeInTheDocument();
  });

  it('saves only the fields that were changed', async () => {
    const fetch = renderApp({ me: admin, data }, '/items/WEB-1');
    await heading('WEB-1 Write the copy');

    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Keep it clear' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(sent(fetch, 'PATCH')).toEqual([
        {
          url: '/api/v1/items/WEB-1',
          body: { description: 'Keep it clear', descriptionVersion: 3 },
        },
      ]),
    );
  });

  it('opens an item beside the list and closes back to it', async () => {
    renderApp({ me: admin, data }, '/projects/WEB');
    await heading('Website');

    fireEvent.click(await screen.findByRole('link', { name: 'Write the copy' }));
    await heading('WEB-1 Write the copy');
    expect(screen.getByRole('heading', { level: 1, name: 'Website' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Item' })).toBeNull());
  });

  it('renames and reprioritises an item from its row', async () => {
    const fetch = renderApp({ me: admin, data }, '/projects/WEB');
    await heading('Website');

    fireEvent.click(await screen.findByRole('button', { name: 'Rename WEB-1' }));
    const title = screen.getByRole('textbox', { name: 'Title of WEB-1' });
    fireEvent.change(title, { target: { value: 'Write the words' } });
    fireEvent.keyDown(title, { key: 'Enter' });
    fireEvent.change(screen.getByRole('combobox', { name: 'Priority of WEB-1' }), {
      target: { value: 'HIGH' },
    });

    await waitFor(() =>
      expect(sent(fetch, 'PATCH').map(({ body }) => body)).toEqual([
        { title: 'Write the words' },
        { priority: 'HIGH' },
      ]),
    );
  });

  it('adds an item from the foot of a board column', async () => {
    const fetch = renderApp({ me: admin, data }, '/projects/WEB?layout=board');
    await heading('Website');

    fireEvent.click(await screen.findByRole('button', { name: 'Add item to To do' }));
    const title = screen.getByRole('textbox', { name: 'New item in To do' });
    fireEvent.change(title, { target: { value: 'Check the links' } });
    fireEvent.submit(title);

    await waitFor(() =>
      expect(sent(fetch, 'POST').map(({ body }) => body)).toEqual([
        { title: 'Check the links', type: 'TASK' },
      ]),
    );
  });

  it('asks before closing the panel over something typed and not saved', async () => {
    const confirm = vi.fn<(question: string) => boolean>(() => false);
    vi.stubGlobal('confirm', confirm);
    renderApp({ me: admin, data }, '/projects/WEB');

    fireEvent.click(await screen.findByRole('link', { name: 'Write the copy' }));
    await heading('WEB-1 Write the copy');
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Half a thought' } });
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(confirm).toHaveBeenCalledOnce();
    expect(screen.getByRole('dialog', { name: 'Item' })).toBeInTheDocument();
  });
});
