import { Module } from '@nestjs/common';
import { ProjectsModule } from '../projects/projects.module.js';
import { MailerService } from './mailer.service.js';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsService } from './notifications.service.js';

@Module({
  imports: [ProjectsModule],
  controllers: [NotificationsController],
  providers: [NotificationsService, MailerService],
})
export class NotificationsModule {}
