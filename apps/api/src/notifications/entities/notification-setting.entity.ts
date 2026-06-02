import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn,
} from 'typeorm';

@Entity('notification_settings')
export class NotificationSetting {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tenant_id', unique: true })
  tenantId: string;

  @Column({ default: false })
  enabled: boolean;

  @Column({ name: 'bot_token', type: 'varchar', length: 200, nullable: true })
  botToken: string | null;

  @Column({ name: 'chat_id', type: 'varchar', length: 100, nullable: true })
  chatId: string | null;

  @Column({ name: 'send_hour', type: 'smallint', default: 8 })
  sendHour: number;

  @Column({ name: 'send_minute', type: 'smallint', default: 0 })
  sendMinute: number;

  @Column({ name: 'last_sent_at', type: 'timestamptz', nullable: true })
  lastSentAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
