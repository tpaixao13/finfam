import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { NotificationsScheduler } from './scheduler/notifications.scheduler';
import { NotificationProducer } from './jobs/notification.producer';
import { NotificationProcessor } from './jobs/notification.processor';
import { NotificationSetting } from './entities/notification-setting.entity';
import { Expense } from '../expenses/entities/expense.entity';
import { QueueModule } from '../queue/queue.module';
import { RlsInterceptor } from '../common/interceptors/rls.interceptor';

@Module({
  imports: [
    TypeOrmModule.forFeature([NotificationSetting, Expense]),
    ScheduleModule.forRoot(),
    QueueModule,
  ],
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    NotificationsScheduler,
    NotificationProducer,
    NotificationProcessor,
    RlsInterceptor,
  ],
})
export class NotificationsModule {}
