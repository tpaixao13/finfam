import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryRunner } from 'typeorm';
import { Expense } from './entities/expense.entity';
import { CreditCard } from '../credit-cards/entities/credit-card.entity';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { ExpenseFiltersDto } from './dto/expense-filters.dto';

/** Calcula (billingYear, billingMonth) com base no dia de compra e closing_day do cartão */
function computeBillingPeriod(
  year: number,
  month: number,
  day: number,
  closingDay: number,
): { billingYear: number; billingMonth: number } {
  if (day <= closingDay) {
    return { billingYear: year, billingMonth: month };
  }
  // Compra depois do fechamento → fatura do próximo mês
  if (month === 12) {
    return { billingYear: year + 1, billingMonth: 1 };
  }
  return { billingYear: year, billingMonth: month + 1 };
}

@Injectable()
export class ExpensesService {
  constructor(
    @InjectRepository(Expense) private repo: Repository<Expense>,
  ) {}

  async findAll(filters: ExpenseFiltersDto, tenantId: string, qr: QueryRunner) {
    const manager = qr.manager;
    const { page = 1, limit = 50, userId, year, month, category, paymentMethod, paid } = filters;

    const qb = manager
      .createQueryBuilder(Expense, 'e')
      .where('e.tenant_id = :tenantId', { tenantId })
      .orderBy('e.year', 'DESC')
      .addOrderBy('e.month', 'DESC')
      .addOrderBy('e.day', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (userId)        qb.andWhere('e.user_id = :userId', { userId });
    // Para cartões: filtra pelo mês de fatura; para outros: pelo mês de compra
    if (year)          qb.andWhere('COALESCE(e.billing_year,  e.year)  = :year',  { year });
    if (month)         qb.andWhere('COALESCE(e.billing_month, e.month) = :month', { month });
    if (category)      qb.andWhere('e.category = :category', { category });
    if (paymentMethod) qb.andWhere('e.payment_method = :paymentMethod', { paymentMethod });
    if (paid !== undefined) qb.andWhere('e.paid = :paid', { paid });

    const [items, total] = await qb.getManyAndCount();
    return { items, total, page, limit };
  }

  async findOne(id: string, tenantId: string, qr: QueryRunner): Promise<Expense> {
    const expense = await qr.manager.findOne(Expense, {
      where: { id, tenantId },
    });
    if (!expense) throw new NotFoundException('Despesa não encontrada');
    return expense;
  }

  async create(
    dto: CreateExpenseDto,
    requestUserId: string,
    tenantId: string,
    qr: QueryRunner,
  ): Promise<Expense> {
    const userId = dto.userId ?? requestUserId;
    let billingYear: number | null = null;
    let billingMonth: number | null = null;

    if (dto.creditCardId) {
      const card = await qr.manager.findOne(CreditCard, {
        where: { id: dto.creditCardId, tenantId },
      });
      if (card) {
        const billing = computeBillingPeriod(dto.year, dto.month, dto.day, card.closingDay);
        billingYear  = billing.billingYear;
        billingMonth = billing.billingMonth;
      }
    }

    const expense = qr.manager.create(Expense, {
      ...dto,
      userId,
      tenantId,
      billingYear,
      billingMonth,
    });
    return qr.manager.save(Expense, expense);
  }

  async update(
    id: string,
    dto: Partial<CreateExpenseDto>,
    tenantId: string,
    qr: QueryRunner,
  ): Promise<Expense> {
    const expense = await this.findOne(id, tenantId, qr);

    // Recalcula billing se trocar cartão ou data
    if (dto.creditCardId !== undefined || dto.day !== undefined || dto.month !== undefined || dto.year !== undefined) {
      const creditCardId = dto.creditCardId ?? expense.creditCardId;
      const day   = dto.day   ?? expense.day;
      const month = dto.month ?? expense.month;
      const year  = dto.year  ?? expense.year;

      if (creditCardId) {
        const card = await qr.manager.findOne(CreditCard, {
          where: { id: creditCardId, tenantId },
        });
        if (card) {
          const billing = computeBillingPeriod(year, month, day, card.closingDay);
          expense.billingYear  = billing.billingYear;
          expense.billingMonth = billing.billingMonth;
        }
      } else {
        expense.billingYear  = null;
        expense.billingMonth = null;
      }
    }

    Object.assign(expense, dto);
    return qr.manager.save(Expense, expense);
  }

  async remove(id: string, tenantId: string, qr: QueryRunner): Promise<void> {
    const expense = await this.findOne(id, tenantId, qr);
    await qr.manager.remove(Expense, expense);
  }

  async togglePaid(id: string, tenantId: string, qr: QueryRunner): Promise<Expense> {
    const expense = await this.findOne(id, tenantId, qr);
    expense.paid = !expense.paid;
    return qr.manager.save(Expense, expense);
  }

  async summary(tenantId: string, year: number, month: number, qr: QueryRunner) {
    const rows = await qr.manager
      .createQueryBuilder(Expense, 'e')
      .select('e.user_id', 'userId')
      .addSelect('e.category', 'category')
      .addSelect('SUM(e.amount)', 'total')
      .addSelect('COUNT(*)', 'count')
      .where('e.tenant_id = :tenantId', { tenantId })
      .andWhere('COALESCE(e.billing_year,  e.year)  = :year',  { year })
      .andWhere('COALESCE(e.billing_month, e.month) = :month', { month })
      .groupBy('e.user_id, e.category')
      .getRawMany();

    return rows;
  }
}
