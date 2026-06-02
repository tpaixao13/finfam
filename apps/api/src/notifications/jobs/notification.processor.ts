import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { NotificationsService } from '../notifications.service';
import { NotificationJobData } from './notification.producer';

@Processor('notifications')
export class NotificationProcessor extends WorkerHost {
  constructor(private notificationsService: NotificationsService) {
    super();
  }

  async process(job: Job<NotificationJobData>) {
    if (job.name !== 'send-reminder') return;
    return this.notificationsService.sendScheduled(job.data);
  }
}
