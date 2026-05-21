import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, Req, HttpCode, UseInterceptors,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Request } from 'express';
import { QueryRunner } from 'typeorm';
import { ExpensesService } from './expenses.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { ExpenseFiltersDto } from './dto/expense-filters.dto';
import { RlsInterceptor } from '../common/interceptors/rls.interceptor';
import { CurrentUser } from '../common/decorators/user.decorator';

@ApiTags('expenses')
@ApiBearerAuth()
@Controller('expenses')
@UseInterceptors(RlsInterceptor)
export class ExpensesController {
  constructor(private service: ExpensesService) {}

  @Get()
  findAll(
    @Query() filters: ExpenseFiltersDto,
    @CurrentUser('tenantId') tenantId: string,
    @Req() req: Request & { queryRunner: QueryRunner },
  ) {
    return this.service.findAll(filters, tenantId, req.queryRunner);
  }

  @Get('summary')
  summary(
    @Query('year') year: number,
    @Query('month') month: number,
    @CurrentUser('tenantId') tenantId: string,
    @Req() req: Request & { queryRunner: QueryRunner },
  ) {
    return this.service.summary(tenantId, year, month, req.queryRunner);
  }

  @Get(':id')
  findOne(
    @Param('id') id: string,
    @CurrentUser('tenantId') tenantId: string,
    @Req() req: Request & { queryRunner: QueryRunner },
  ) {
    return this.service.findOne(id, tenantId, req.queryRunner);
  }

  @Post()
  @HttpCode(201)
  create(
    @Body() dto: CreateExpenseDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('tenantId') tenantId: string,
    @Req() req: Request & { queryRunner: QueryRunner },
  ) {
    return this.service.create(dto, userId, tenantId, req.queryRunner);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: Partial<CreateExpenseDto>,
    @CurrentUser('tenantId') tenantId: string,
    @Req() req: Request & { queryRunner: QueryRunner },
  ) {
    return this.service.update(id, dto, tenantId, req.queryRunner);
  }

  @Patch(':id/toggle-paid')
  togglePaid(
    @Param('id') id: string,
    @CurrentUser('tenantId') tenantId: string,
    @Req() req: Request & { queryRunner: QueryRunner },
  ) {
    return this.service.togglePaid(id, tenantId, req.queryRunner);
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
