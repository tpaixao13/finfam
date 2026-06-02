import {
  Controller, Get, Post, Patch, Delete,
  Param, Body, Req, HttpCode, UseInterceptors,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Request } from 'express';
import { CreditCardsService } from './credit-cards.service';
import { CreateCreditCardDto } from './dto/create-credit-card.dto';
import { UpdateCreditCardDto } from './dto/update-credit-card.dto';
import { RlsInterceptor } from '../common/interceptors/rls.interceptor';
import { CurrentUser } from '../common/decorators/user.decorator';

interface AuthUser { userId: string; tenantId: string }

@ApiTags('credit-cards')
@ApiBearerAuth()
@UseInterceptors(RlsInterceptor)
@Controller('credit-cards')
export class CreditCardsController {
  constructor(private readonly svc: CreditCardsService) {}

  @Get()
  findAll(@Req() req: Request, @CurrentUser() user: AuthUser) {
    return this.svc.findAll(user.tenantId, req['queryRunner']);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser, @Req() req: Request) {
    return this.svc.findOne(id, user.tenantId, req['queryRunner']);
  }

  @Post()
  @HttpCode(201)
  create(
    @Body() dto: CreateCreditCardDto,
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
  ) {
    return this.svc.create(dto, user.userId, user.tenantId, req['queryRunner']);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCreditCardDto,
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
  ) {
    return this.svc.update(id, dto, user.tenantId, req['queryRunner']);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser, @Req() req: Request) {
    return this.svc.remove(id, user.tenantId, req['queryRunner']);
  }
}
