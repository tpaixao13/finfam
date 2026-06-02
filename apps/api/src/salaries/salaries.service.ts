import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryRunner } from 'typeorm';
import { Salary } from './entities/salary.entity';
import { CreateSalaryDto } from './dto/create-salary.dto';

export { CreateSalaryDto };

@Injectable()
export class SalariesService {
  constructor(
    @InjectRepository(Salary) private repo: Repository<Salary>,
  ) {}

  async findAll(
    tenantId: string,
    year: number,
    month: number,
    qr: QueryRunner,
  ): Promise<Salary[]> {
    return qr.manager.find(Salary, {
      where: { tenantId, year, month },
      order: { createdAt: 'ASC' },
    });
  }

  async create(
    dto: CreateSalaryDto,
    requestUserId: string,
    tenantId: string,
    qr: QueryRunner,
  ): Promise<Salary[]> {
    const userId = dto.userId ?? requestUserId;
    const count = dto.months ?? 1;
    const records: Salary[] = [];

    for (let i = 0; i < count; i++) {
      const totalMonths = dto.month + i - 1;
      const year = dto.year + Math.floor(totalMonths / 12);
      const month = (totalMonths % 12) + 1;

      const salary = qr.manager.create(Salary, {
        ...dto,
        userId,
        tenantId,
        year,
        month,
      });
      records.push(await qr.manager.save(Salary, salary));
    }
    return records;
  }

  async remove(id: string, tenantId: string, qr: QueryRunner): Promise<void> {
    const salary = await qr.manager.findOne(Salary, { where: { id, tenantId } });
    if (!salary) throw new NotFoundException('Renda não encontrada');
    await qr.manager.remove(Salary, salary);
  }

  async toggleReceived(id: string, tenantId: string, qr: QueryRunner): Promise<Salary> {
    const salary = await qr.manager.findOne(Salary, { where: { id, tenantId } });
    if (!salary) throw new NotFoundException('Renda não encontrada');
    salary.received = !salary.received;
    return qr.manager.save(Salary, salary);
  }
}
