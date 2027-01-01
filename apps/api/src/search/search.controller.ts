import { Controller, Get, Query } from '@nestjs/common';
import { type SearchResult, searchQuerySchema } from '@workcharter/shared';
import { CurrentUser } from '../auth/decorators.js';
import { ZodPipe } from '../common/zod.pipe.js';
import type { User } from '../generated/prisma/client.js';
import { SearchService } from './search.service.js';

@Controller('search')
export class SearchController {
  constructor(private readonly searches: SearchService) {}

  @Get()
  search(
    @CurrentUser() user: User,
    @Query('q', new ZodPipe(searchQuerySchema)) query: string,
  ): Promise<SearchResult[]> {
    return this.searches.search(user, query);
  }
}
