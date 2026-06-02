import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn,
} from 'typeorm';

@Entity('credit_cards')
export class CreditCard {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tenant_id' })
  tenantId: string;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ length: 100 })
  name: string;

  @Column({ length: 30, nullable: true })
  bank: string | null;

  /** Dia de fechamento da fatura — compras APÓS este dia vão para a próxima fatura */
  @Column({ name: 'closing_day', type: 'smallint' })
  closingDay: number;

  /** Dia de vencimento da fatura */
  @Column({ name: 'due_day', type: 'smallint' })
  dueDay: number;

  @Column({ name: 'last_four_digits', type: 'char', length: 4, nullable: true })
  lastFourDigits: string | null;

  /** Cor de exibição no frontend (ex: 'purple', 'blue', 'green') */
  @Column({ length: 20, default: 'gray' })
  color: string;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
