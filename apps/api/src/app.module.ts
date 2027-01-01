import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { AttachmentsModule } from './attachments/attachments.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CommentsModule } from './comments/comments.module.js';
import { ConfigModule, ENV } from './config/config.module.js';
import type { Env } from './config/env.js';
import { DatabaseModule } from './database/database.module.js';
import { FieldsModule } from './fields/fields.module.js';
import { ItemTypesModule } from './item-types/item-types.module.js';
import { ItemsModule } from './items/items.module.js';
import { LiveModule } from './live/live.module.js';
import { MyWorkModule } from './my-work/my-work.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { ProjectsModule } from './projects/projects.module.js';
import { SearchModule } from './search/search.module.js';
import { SetupModule } from './setup/setup.module.js';
import { SpacesModule } from './spaces/spaces.module.js';
import { SprintsModule } from './sprints/sprints.module.js';
import { SystemModule } from './system/system.module.js';
import { TransferModule } from './transfer/transfer.module.js';
import { UsersModule } from './users/users.module.js';
import { ViewsModule } from './views/views.module.js';
import { WorkflowsModule } from './workflows/workflows.module.js';

@Module({
  imports: [
    ConfigModule,
    DatabaseModule,
    AuthModule,
    SetupModule,
    UsersModule,
    SpacesModule,
    ProjectsModule,
    ItemsModule,
    ItemTypesModule,
    WorkflowsModule,
    FieldsModule,
    ViewsModule,
    SprintsModule,
    CommentsModule,
    AttachmentsModule,
    MyWorkModule,
    NotificationsModule,
    SearchModule,
    TransferModule,
    LiveModule,
    SystemModule,
    ServeStaticModule.forRootAsync({
      inject: [ENV],
      useFactory: (env: Env) =>
        env.WEB_ROOT ? [{ rootPath: env.WEB_ROOT, exclude: ['/api/{*path}'] }] : [],
    }),
  ],
})
export class AppModule {}
