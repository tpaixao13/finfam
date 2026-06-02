import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { ImportPreviewItem } from '../importers/import.service';

export interface ImportJobData {
  items: ImportPreviewItem[];
  userId: string;
  tenantId: string;
}

@Injectable()
export class ImportProducer {
  constructor(@InjectQueue('imports') private queue: Queue) {}

  async enqueueImport(data: ImportJobData): Promise<void> {
    await this.queue.add('process-import', data, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
      removeOnComplete: true,
      removeOnFail: false,
    });
  }
}
