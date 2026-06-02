import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { ExpensesController } from './expenses.controller';
import { ExpensesService } from './expenses.service';
import { ImportController } from './importers/import.controller';
import { ImportService } from './importers/import.service';
import { ImportProducer } from './jobs/import.producer';
import { ImportProcessor } from './jobs/import.processor';
import { Expense } from './entities/expense.entity';
import { RlsInterceptor } from '../common/interceptors/rls.interceptor';
import { QueueModule } from '../queue/queue.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Expense]),
    MulterModule.register({ storage: memoryStorage() }),
    QueueModule,
  ],
  controllers: [ExpensesController, ImportController],
  providers: [
    ExpensesService,
    ImportService,
    ImportProducer,
    ImportProcessor,
    RlsInterceptor,
  ],
  exports: [ExpensesService],
})
export class ExpensesModule {}
