import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { searchQuerySchema, searchResultSchema } from '@workcharter/shared';
import { z } from 'zod';
import { call } from './client.js';

export const useSearch = (query: string) =>
  useQuery({
    queryKey: ['search', query],
    queryFn: () =>
      call(z.array(searchResultSchema), 'GET', `/search?q=${encodeURIComponent(query)}`),
    enabled: searchQuerySchema.safeParse(query).success,
    placeholderData: keepPreviousData,
  });
