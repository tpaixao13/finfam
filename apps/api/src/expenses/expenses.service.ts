import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryRunner } from 'typeorm';
import { Expense } from './entities/expense.entity';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { ExpenseFiltersDto } from './dto/expense-filters.dto';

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
    if (year)          qb.andWhere('e.year = :year', { year });
    if (month)         qb.andWhere('e.month = :month', { month });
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
    const expense = qr.manager.create(Expense, {
      ...dto,
      userId,
      tenantId,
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
      .where('e.tenant_id = :tenantId AND e.year = :year AND e.month = :month', {
        tenantId, year, month,
      })
      .groupBy('e.user_id, e.category')
      .getRawMany();

    return rows;
  }
}
