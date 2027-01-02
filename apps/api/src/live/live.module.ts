import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ItemsModule } from '../items/items.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { LiveGateway } from './live.gateway.js';
import { LiveInterceptor } from './live.interceptor.js';

@Module({
  imports: [ItemsModule, ProjectsModule],
  providers: [LiveGateway, { provide: APP_INTERCEPTOR, useClass: LiveInterceptor }],
})
export class LiveModule {}
