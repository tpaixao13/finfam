import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn, OneToMany,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export type PlanType = 'trial' | 'starter' | 'family' | 'lifetime';

@Entity('tenants')
export class Tenant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 100 })
  name: string;

  @Column({ length: 50, unique: true })
  slug: string;

  @Column({ type: 'enum', enum: ['trial', 'starter', 'family', 'lifetime'], default: 'trial' })
  plan: PlanType;

  @Column({ name: 'max_members', type: 'smallint', default: 1 })
  maxMembers: number;

  @Column({ name: 'extra_members', type: 'smallint', default: 0 })
  extraMembers: number;

  @Column({ name: 'trial_expires_at', type: 'timestamptz', nullable: true })
  trialExpiresAt: Date | null;

  @Column({ name: 'plan_expires_at', type: 'timestamptz', nullable: true })
  planExpiresAt: Date | null;

  @Column({ name: 'stripe_customer_id', type: 'varchar', nullable: true, length: 100 })
  stripeCustomerId: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @OneToMany(() => User, (user) => user.tenant)
  users: User[];

  get isTrialExpired(): boolean {
    if (this.plan !== 'trial') return false;
    return this.trialExpiresAt ? this.trialExpiresAt < new Date() : false;
  }

  get maxTotalMembers(): number {
    return this.maxMembers + this.extraMembers;
  }
}
