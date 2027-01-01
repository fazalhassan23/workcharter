import { useQueryClient } from '@tanstack/react-query';
import { LIVE_PATH } from '@workcharter/shared';
import { useEffect } from 'react';
import { io } from 'socket.io-client';

/** Fetches a project's data again when anyone changes it. */
export function useLiveUpdates(projectKey: string) {
  const client = useQueryClient();

  useEffect(() => {
    const socket = io({ path: LIVE_PATH });
    const refresh = () => {
      void client.invalidateQueries({ queryKey: ['items'] });
      void client.invalidateQueries({ queryKey: ['projects'] });
    };
    // also after a reconnect, as changes may have been missed while away
    socket.on('connect', () => {
      socket.emit('watch', projectKey);
      refresh();
    });
    socket.on('changed', refresh);
    return () => {
      socket.close();
    };
  }, [client, projectKey]);
}
