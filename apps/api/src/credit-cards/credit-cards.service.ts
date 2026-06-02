import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryRunner } from 'typeorm';
import { CreditCard } from './entities/credit-card.entity';
import { CreateCreditCardDto } from './dto/create-credit-card.dto';
import { UpdateCreditCardDto } from './dto/update-credit-card.dto';

@Injectable()
export class CreditCardsService {
  constructor(
    @InjectRepository(CreditCard) private repo: Repository<CreditCard>,
  ) {}

  async findAll(tenantId: string, qr: QueryRunner): Promise<CreditCard[]> {
    return qr.manager.find(CreditCard, {
      where: { tenantId, isActive: true },
      order: { name: 'ASC' },
    });
  }

  async findOne(id: string, tenantId: string, qr: QueryRunner): Promise<CreditCard> {
    const card = await qr.manager.findOne(CreditCard, { where: { id, tenantId } });
    if (!card) throw new NotFoundException('Cartão não encontrado');
    return card;
  }

  async create(
    dto: CreateCreditCardDto,
    userId: string,
    tenantId: string,
    qr: QueryRunner,
  ): Promise<CreditCard> {
    const card = qr.manager.create(CreditCard, { ...dto, userId, tenantId });
    return qr.manager.save(CreditCard, card);
  }

  async update(
    id: string,
    dto: UpdateCreditCardDto,
    tenantId: string,
    qr: QueryRunner,
  ): Promise<CreditCard> {
    const card = await this.findOne(id, tenantId, qr);
    Object.assign(card, dto);
    return qr.manager.save(CreditCard, card);
  }

  async remove(id: string, tenantId: string, qr: QueryRunner): Promise<void> {
    const card = await this.findOne(id, tenantId, qr);
    await qr.manager.remove(CreditCard, card);
  }
}
