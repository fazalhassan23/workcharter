import { Controller, Get } from '@nestjs/common';
import type { MyItem } from '@workcharter/shared';
import { CurrentUser } from '../auth/decorators.js';
import type { User } from '../generated/prisma/client.js';
import { MyWorkService } from './my-work.service.js';

@Controller('my-work')
export class MyWorkController {
  constructor(private readonly work: MyWorkService) {}

  @Get()
  list(@CurrentUser() user: User): Promise<MyItem[]> {
    return this.work.list(user);
  }
}
