import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationSetting } from './entities/notification-setting.entity';
import { Expense } from '../expenses/entities/expense.entity';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { NotificationJobData } from './jobs/notification.producer';
import { escapeHtml, trimMessage } from './utils';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(NotificationSetting)
    private settingsRepo: Repository<NotificationSetting>,
    @InjectRepository(Expense)
    private expensesRepo: Repository<Expense>,
  ) {}

  async getSettings(tenantId: string): Promise<NotificationSetting | null> {
    return this.settingsRepo.findOne({ where: { tenantId } });
  }

  async upsertSettings(
    tenantId: string,
    dto: UpdateNotificationDto,
  ): Promise<NotificationSetting> {
    let setting = await this.settingsRepo.findOne({ where: { tenantId } });
    if (!setting) {
      setting = this.settingsRepo.create({ tenantId, ...dto });
    } else {
      Object.assign(setting, dto);
    }
    return this.settingsRepo.save(setting);
  }

  async deleteSettings(tenantId: string): Promise<void> {
    await this.settingsRepo.delete({ tenantId });
  }

  async testSend(tenantId: string): Promise<void> {
    const setting = await this.settingsRepo.findOne({ where: { tenantId } });
    if (!setting?.botToken || !setting.chatId) {
      throw new BadRequestException('bot_token e chat_id são obrigatórios');
    }
    const html =
      (await this.buildDailyReminder(tenantId)) ??
      '<b>FinFam</b>\n\nTeste de conexão bem-sucedido! ✅';
    await this.sendMessage(setting.botToken, setting.chatId, html);
  }

  async sendScheduled(data: NotificationJobData): Promise<void> {
    const setting = await this.settingsRepo.findOne({
      where: { tenantId: data.tenantId },
    });
    if (!setting?.botToken || !setting.chatId) return;

    const html = await this.buildDailyReminder(data.tenantId);
    if (!html) return;

    await this.sendMessage(setting.botToken, setting.chatId, html);
  }

  async sendMessage(
    botToken: string,
    chatId: string,
    html: string,
  ): Promise<void> {
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5_000);

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text: html, parse_mode: 'HTML' }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(
          `Telegram API ${res.status}: ${(body as { description?: string }).description ?? 'erro desconhecido'}`,
        );
      }
    } finally {
      clearTimeout(timer);
    }
  }

  private async buildDailyReminder(tenantId: string): Promise<string | null> {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;

    const expenses = await this.expensesRepo.find({
      where: { tenantId, year, month, paid: false },
      order: { day: 'ASC' },
      take: 20,
    });

    if (expenses.length === 0) return null;

    const total = expenses.reduce((s, e) => s + Number(e.amount), 0);
    const lines = expenses
      .map(
        (e) =>
          `  • ${escapeHtml(e.description)} — R$ ${Number(e.amount)
            .toFixed(2)
            .replace('.', ',')}`,
      )
      .join('\n');

    return trimMessage(
      [
        `<b>FinFam — Lembretes do dia</b> 📊`,
        ``,
        `<b>Despesas em aberto (${month}/${year}):</b>`,
        lines,
        ``,
        `<b>Total pendente:</b> R$ ${total.toFixed(2).replace('.', ',')}`,
      ].join('\n'),
    );
  }
}
