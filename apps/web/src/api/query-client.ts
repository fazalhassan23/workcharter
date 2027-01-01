import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { ApiError } from './client.js';
import { forgetSession } from './session.js';

export function createQueryClient(): QueryClient {
  // a session that has run out shows the sign-in page, whichever request finds out
  const onError = (error: Error) => {
    if (error instanceof ApiError && error.status === 401) forgetSession(client);
  };
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        // asking again will not change a refusal, only a failure to get an answer
        retry: (failures, error) =>
          failures < 3 && !(error instanceof ApiError && error.status < 500),
      },
    },
  });
  return client;
}
