import {
  Entity, PrimaryGeneratedColumn, Column,
  ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export type ExpenseCategory =
  | 'food' | 'transport' | 'health' | 'education'
  | 'leisure' | 'housing' | 'clothing' | 'subscriptions'
  | 'investment' | 'other';

export type PaymentMethod =
  | 'pix' | 'credit_card' | 'debit_card' | 'cash'
  | 'meal_voucher' | 'food_voucher' | 'bank_transfer';

export type BankName =
  | 'nubank' | 'itau' | 'bradesco' | 'santander' | 'bb'
  | 'caixa' | 'inter' | 'c6' | 'xp' | 'btg' | 'other';

@Entity('expenses')
export class Expense {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tenant_id' })
  tenantId: string;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'installment_group_id', type: 'uuid', nullable: true })
  installmentGroupId: string | null;

  @Column({ name: 'recurring_group_id', type: 'uuid', nullable: true })
  recurringGroupId: string | null;

  @Column({ name: 'installment_number', type: 'smallint', nullable: true })
  installmentNumber: number | null;

  @Column({ name: 'recurring_number', type: 'smallint', nullable: true })
  recurringNumber: number | null;

  @Column({ length: 300 })
  description: string;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  amount: number;

  @Column({
    type: 'enum',
    enum: ['food','transport','health','education','leisure','housing','clothing','subscriptions','investment','other'],
    default: 'other',
  })
  category: ExpenseCategory;

  @Column({
    name: 'payment_method',
    type: 'enum',
    enum: ['pix','credit_card','debit_card','cash','meal_voucher','food_voucher','bank_transfer'],
  })
  paymentMethod: PaymentMethod;

  @Column({
    type: 'enum',
    enum: ['nubank','itau','bradesco','santander','bb','caixa','inter','c6','xp','btg','other'],
    nullable: true,
  })
  bank: BankName | null;

  @Column({ type: 'smallint' })
  year: number;

  @Column({ type: 'smallint' })
  month: number;

  @Column({ type: 'smallint' })
  day: number;

  @Column({ default: false })
  paid: boolean;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ name: 'external_hash', type: 'varchar', length: 64, nullable: true })
  externalHash: string | null;

  /** FK para o cartão de crédito (opcional) */
  @Column({ name: 'credit_card_id', type: 'uuid', nullable: true })
  creditCardId: string | null;

  /** Mês de fatura calculado pelo closing_day do cartão (null = sem cartão) */
  @Column({ name: 'billing_year', type: 'smallint', nullable: true })
  billingYear: number | null;

  @Column({ name: 'billing_month', type: 'smallint', nullable: true })
  billingMonth: number | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
