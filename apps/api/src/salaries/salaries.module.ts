import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SalariesController } from './salaries.controller';
import { SalariesService } from './salaries.service';
import { Salary } from './entities/salary.entity';
import { RlsInterceptor } from '../common/interceptors/rls.interceptor';

@Module({
  imports: [TypeOrmModule.forFeature([Salary])],
  controllers: [SalariesController],
  providers: [SalariesService, RlsInterceptor],
  exports: [SalariesService],
})
export class SalariesModule {}
