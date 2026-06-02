import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

export interface NotificationJobData {
  tenantId: string;
}

@Injectable()
export class NotificationProducer {
  constructor(@InjectQueue('notifications') private queue: Queue) {}

  async enqueueReminder(data: NotificationJobData): Promise<void> {
    await this.queue.add('send-reminder', data, {
      attempts: 5,
      backoff: { type: 'exponential', delay: 10_000 },
      removeOnComplete: true,
      removeOnFail: false,
    });
  }
}
