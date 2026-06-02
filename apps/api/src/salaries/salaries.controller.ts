import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, Req, HttpCode, UseInterceptors,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Request } from 'express';
import { QueryRunner } from 'typeorm';
import { SalariesService } from './salaries.service';
import { CreateSalaryDto } from './dto/create-salary.dto';
import { RlsInterceptor } from '../common/interceptors/rls.interceptor';
import { CurrentUser } from '../common/decorators/user.decorator';

@ApiTags('salaries')
@ApiBearerAuth()
@Controller('salaries')
@UseInterceptors(RlsInterceptor)
export class SalariesController {
  constructor(private service: SalariesService) {}

  @Get()
  findAll(
    @Query('year') year: number,
    @Query('month') month: number,
    @CurrentUser('tenantId') tenantId: string,
    @Req() req: Request & { queryRunner: QueryRunner },
  ) {
    return this.service.findAll(tenantId, year, month, req.queryRunner);
  }

  @Post()
  @HttpCode(201)
  create(
    @Body() dto: CreateSalaryDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('tenantId') tenantId: string,
    @Req() req: Request & { queryRunner: QueryRunner },
  ) {
    return this.service.create(dto, userId, tenantId, req.queryRunner);
  }

  @Patch(':id/toggle-received')
  toggleReceived(
    @Param('id') id: string,
    @CurrentUser('tenantId') tenantId: string,
    @Req() req: Request & { queryRunner: QueryRunner },
  ) {
    return this.service.toggleReceived(id, tenantId, req.queryRunner);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @Param('id') id: string,
    @CurrentUser('tenantId') tenantId: string,
    @Req() req: Request & { queryRunner: QueryRunner },
  ) {
    return this.service.remove(id, tenantId, req.queryRunner);
  }
}
