import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryRunner } from 'typeorm';
import { Investment } from './entities/investment.entity';
import { CreateInvestmentDto } from './dto/create-investment.dto';

export { CreateInvestmentDto };

@Injectable()
export class InvestmentsService {
  constructor(
    @InjectRepository(Investment) private repo: Repository<Investment>,
  ) {}

  async findAll(tenantId: string, qr: QueryRunner): Promise<Investment[]> {
    return qr.manager.find(Investment, {
      where: { tenantId },
      order: { year: 'DESC', month: 'DESC', createdAt: 'DESC' },
    });
  }

  async create(
    dto: CreateInvestmentDto,
    requestUserId: string,
    tenantId: string,
    qr: QueryRunner,
  ): Promise<Investment> {
    const investment = qr.manager.create(Investment, {
      ...dto,
      userId: dto.userId ?? requestUserId,
      tenantId,
    });
    return qr.manager.save(Investment, investment);
  }

  async update(
    id: string,
    dto: Partial<CreateInvestmentDto>,
    tenantId: string,
    qr: QueryRunner,
  ): Promise<Investment> {
    const inv = await qr.manager.findOne(Investment, { where: { id, tenantId } });
    if (!inv) throw new NotFoundException('Investimento não encontrado');
    Object.assign(inv, dto);
    return qr.manager.save(Investment, inv);
  }

  async remove(id: string, tenantId: string, qr: QueryRunner): Promise<void> {
    const inv = await qr.manager.findOne(Investment, { where: { id, tenantId } });
    if (!inv) throw new NotFoundException('Investimento não encontrado');
    await qr.manager.remove(Investment, inv);
  }
}
