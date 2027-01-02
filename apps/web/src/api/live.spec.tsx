import { focusManager, QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { useLiveUpdates } from './live.js';

const handlers = new Map<string, () => void>();
vi.mock('socket.io-client', () => ({
  io: () => ({
    on: (event: string, handler: () => void) => handlers.set(event, handler),
    emit: vi.fn<(event: string, key: string) => void>(),
    close: vi.fn<() => void>(),
  }),
}));

const setHidden = (hidden: boolean) => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(hidden ? 'hidden' : 'visible');
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(hidden);
  act(() => {
    focusManager.onFocus();
  });
};

afterEach(() => {
  vi.restoreAllMocks();
});

function watch(load: () => Promise<string>) {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  renderHook(
    () => {
      useLiveUpdates('WEB');
      return useQuery({ queryKey: ['items'], queryFn: load });
    },
    { wrapper },
  );
}

it('lets a slow answer finish and then asks once more, however often it is told', async () => {
  const waiting: ((value: string) => void)[] = [];
  const load = vi.fn<() => Promise<string>>(
    () => new Promise<string>((resolve) => waiting.push(resolve)),
  );
  watch(load);
  await act(async () => waiting[0]?.('first'));

  act(() => {
    for (let i = 0; i < 5; i++) handlers.get('changed')?.();
  });
  expect(load).toHaveBeenCalledTimes(2);

  await act(async () => waiting[1]?.('second'));
  await waitFor(() => expect(load).toHaveBeenCalledTimes(3));
  await act(async () => waiting[2]?.('third'));
  expect(load).toHaveBeenCalledTimes(3);
});

it('waits until a hidden tab is shown before asking again', async () => {
  const load = vi.fn<() => Promise<string>>(() => Promise.resolve('items'));
  watch(load);
  await waitFor(() => expect(load).toHaveBeenCalledTimes(1));

  setHidden(true);
  act(() => handlers.get('changed')?.());
  expect(load).toHaveBeenCalledTimes(1);

  setHidden(false);
  await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
});
