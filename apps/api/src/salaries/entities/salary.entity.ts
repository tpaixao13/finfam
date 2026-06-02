import {
  Entity, PrimaryGeneratedColumn, Column,
  ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('salaries')
export class Salary {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tenant_id' })
  tenantId: string;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'salary_group_id', type: 'uuid', nullable: true })
  salaryGroupId: string | null;

  @Column({ type: 'smallint' })
  year: number;

  @Column({ type: 'smallint' })
  month: number;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  amount: number;

  @Column({ type: 'varchar', nullable: true, length: 200 })
  company: string | null;

  @Column({
    name: 'income_type',
    type: 'enum',
    enum: ['fixed', 'variable'],
    default: 'fixed',
  })
  incomeType: 'fixed' | 'variable';

  @Column({ name: 'payment_day', type: 'smallint', nullable: true })
  paymentDay: number | null;

  @Column({
    name: 'payment_day_type',
    type: 'enum',
    enum: ['fixed', 'business_day'],
    default: 'fixed',
  })
  paymentDayType: 'fixed' | 'business_day';

  @Column({ default: false })
  received: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
