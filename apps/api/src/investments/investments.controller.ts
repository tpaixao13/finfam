import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Req, HttpCode, UseInterceptors,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Request } from 'express';
import { QueryRunner } from 'typeorm';
import { InvestmentsService } from './investments.service';
import { CreateInvestmentDto } from './dto/create-investment.dto';
import { RlsInterceptor } from '../common/interceptors/rls.interceptor';
import { CurrentUser } from '../common/decorators/user.decorator';

@ApiTags('investments')
@ApiBearerAuth()
@Controller('investments')
@UseInterceptors(RlsInterceptor)
export class InvestmentsController {
  constructor(private service: InvestmentsService) {}

  @Get()
  findAll(
    @CurrentUser('tenantId') tenantId: string,
    @Req() req: Request & { queryRunner: QueryRunner },
  ) {
    return this.service.findAll(tenantId, req.queryRunner);
  }

  @Post()
  @HttpCode(201)
  create(
    @Body() dto: CreateInvestmentDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('tenantId') tenantId: string,
    @Req() req: Request & { queryRunner: QueryRunner },
  ) {
    return this.service.create(dto, userId, tenantId, req.queryRunner);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: Partial<CreateInvestmentDto>,
    @CurrentUser('tenantId') tenantId: string,
    @Req() req: Request & { queryRunner: QueryRunner },
  ) {
    return this.service.update(id, dto, tenantId, req.queryRunner);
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
