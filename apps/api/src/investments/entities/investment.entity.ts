import {
  Entity, PrimaryGeneratedColumn, Column,
  ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('investments')
export class Investment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tenant_id' })
  tenantId: string;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ length: 300 })
  description: string;

  @Column({ type: 'numeric', precision: 14, scale: 2 })
  amount: number;

  @Column({
    name: 'investment_type',
    type: 'enum',
    enum: ['fixed_income', 'crypto', 'stocks', 'real_estate'],
  })
  investmentType: 'fixed_income' | 'crypto' | 'stocks' | 'real_estate';

  @Column({ name: 'annual_rate', type: 'numeric', precision: 6, scale: 4, nullable: true })
  annualRate: number | null;

  @Column({ name: 'crypto_coin', type: 'varchar', nullable: true, length: 50 })
  cryptoCoin: string | null;

  @Column({ name: 'crypto_buy_price', type: 'numeric', precision: 18, scale: 8, nullable: true })
  cryptoBuyPrice: number | null;

  @Column({ name: 'crypto_quantity', type: 'numeric', precision: 18, scale: 8, nullable: true })
  cryptoQuantity: number | null;

  @Column({ type: 'smallint' })
  year: number;

  @Column({ type: 'smallint' })
  month: number;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
