import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { ExpensesController } from './expenses.controller';
import { ExpensesService } from './expenses.service';
import { ImportController } from './importers/import.controller';
import { ImportService } from './importers/import.service';
import { Expense } from './entities/expense.entity';
import { RlsInterceptor } from '../common/interceptors/rls.interceptor';

@Module({
  imports: [
    TypeOrmModule.forFeature([Expense]),
    // Armazena uploads em memória (sem gravar em disco)
    MulterModule.register({ storage: memoryStorage() }),
  ],
  controllers: [ExpensesController, ImportController],
  providers: [ExpensesService, ImportService, RlsInterceptor],
  exports: [ExpensesService],
})
export class ExpensesModule {}
