import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationSetting } from '../entities/notification-setting.entity';
import { NotificationProducer } from '../jobs/notification.producer';

@Injectable()
export class NotificationsScheduler {
  constructor(
    @InjectRepository(NotificationSetting)
    private repo: Repository<NotificationSetting>,
    private producer: NotificationProducer,
  ) {}

  @Cron('* * * * *', { timeZone: 'America/Sao_Paulo' })
  async runScheduledJob(): Promise<void> {
    // Convert to São Paulo wall-clock time for the hour/minute match
    const spNow = new Date(
      new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }),
    );
    const hour = spNow.getHours();
    const minute = spNow.getMinutes();

    // Atomic claim: UPDATE returns only the rows that are actually due today
    const result = await this.repo
      .createQueryBuilder('ns')
      .update(NotificationSetting)
      .set({ lastSentAt: () => 'NOW()' })
      .where('enabled = true')
      .andWhere('send_hour = :hour', { hour })
      .andWhere('send_minute = :minute', { minute })
      .andWhere(
        '(last_sent_at IS NULL OR last_sent_at::date < CURRENT_DATE)',
      )
      .returning('tenant_id')
      .execute();

    for (const row of result.raw as { tenant_id: string }[]) {
      await this.producer.enqueueReminder({ tenantId: row.tenant_id });
    }
  }
}
