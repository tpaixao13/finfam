import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { TenantsModule } from './tenants/tenants.module';
import { UsersModule } from './users/users.module';
import { ExpensesModule } from './expenses/expenses.module';
import { SalariesModule } from './salaries/salaries.module';
import { InvestmentsModule } from './investments/investments.module';
import { HealthModule } from './health/health.module';
import { NotificationsModule } from './notifications/notifications.module';
import { QueueModule } from './queue/queue.module';
import { AdminModule } from './admin/admin.module';
import { CreditCardsModule } from './credit-cards/credit-cards.module';
import { pinoLoggerModule } from './logger';

@Module({
  imports: [
    // Configuração de variáveis de ambiente — disponível globalmente
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),

    // Rate limiting global
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 100,
      },
    ]),

    pinoLoggerModule,
    QueueModule,
    DatabaseModule,
    AuthModule,
    TenantsModule,
    UsersModule,
    ExpensesModule,
    SalariesModule,
    InvestmentsModule,
    NotificationsModule,
    HealthModule,
    AdminModule,
    CreditCardsModule,
  ],
})
export class AppModule {}
