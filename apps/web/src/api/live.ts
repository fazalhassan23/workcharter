import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { LIVE_PATH } from '@workcharter/shared';
import { useEffect } from 'react';
import { io } from 'socket.io-client';

/**
 * Asks for the data again, one round at a time. Starting over on every message would
 * never finish a large project that changes often, and would keep the server busy.
 */
function refresher(client: QueryClient) {
  let running = false;
  let askedAgain = false;

  return async function refresh(): Promise<void> {
    if (running) {
      askedAgain = true;
      return;
    }
    running = true;
    do {
      askedAgain = false;
      // a tab nobody is looking at asks again when it is shown, not at every change
      const refetchType = document.hidden ? 'none' : 'active';
      await Promise.all([
        client.invalidateQueries({ queryKey: ['items'], refetchType }),
        client.invalidateQueries({ queryKey: ['projects'], refetchType }),
      ]);
    } while (askedAgain);
    running = false;
  };
}

/** Fetches a project's data again when anyone changes it. */
export function useLiveUpdates(projectKey: string) {
  const client = useQueryClient();

  useEffect(() => {
    const socket = io({ path: LIVE_PATH });
    const refresh = refresher(client);
    // also after a reconnect, as changes may have been missed while away
    socket.on('connect', () => {
      socket.emit('watch', projectKey);
      void refresh();
    });
    socket.on('changed', () => void refresh());
    return () => {
      socket.close();
    };
  }, [client, projectKey]);
}
