import { Processor, WorkerHost } from '@nestjs/bullmq';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Job } from 'bullmq';
import { ImportService } from '../importers/import.service';
import { ImportJobData } from './import.producer';

@Processor('imports')
export class ImportProcessor extends WorkerHost {
  constructor(
    private importService: ImportService,
    @InjectDataSource() private dataSource: DataSource,
  ) {
    super();
  }

  async process(job: Job<ImportJobData>) {
    if (job.name !== 'process-import') return;

    const { items, userId, tenantId } = job.data;
    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();

    try {
      await qr.query(
        `SELECT set_config('app.current_tenant_id', $1, true)`,
        [tenantId],
      );
      const saved = await this.importService.save(items, userId, tenantId, qr);
      await qr.commitTransaction();
      return { saved: saved.length };
    } catch (err) {
      await qr.rollbackTransaction();
      throw err;
    } finally {
      if (!qr.isReleased) await qr.release();
    }
  }
}
