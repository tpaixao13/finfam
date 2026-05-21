import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryRunner } from 'typeorm';
import { parseNubankCsv, parseOfx, parseC6Pdf, ImportError } from './index';
import { BankTransaction } from './types';
import { Expense } from '../entities/expense.entity';
import { ExpenseCategory, PaymentMethod } from '../entities/expense.entity';
import { generateTransactionHash } from './hash.helper';

export type ImportSource = 'nubank' | 'ofx' | 'c6';

export interface ImportPreviewItem extends BankTransaction {
  suggestedCategory: ExpenseCategory;
  externalHash?: string;
}

@Injectable()
export class ImportService {
  constructor(
    @InjectRepository(Expense) private repo: Repository<Expense>,
  ) {}

  async preview(
    source: ImportSource,
    fileBuffer: Buffer,
    refYear?: number,
  ): Promise<ImportPreviewItem[]> {
    let transactions: BankTransaction[];

    try {
      switch (source) {
        case 'nubank':
          transactions = parseNubankCsv(fileBuffer);
          break;
        case 'ofx':
          transactions = await parseOfx(fileBuffer);
          break;
        case 'c6':
          transactions = await parseC6Pdf(fileBuffer, refYear);
          break;
      }
    } catch (err) {
      if (err instanceof ImportError) {
        throw new BadRequestException(err.message);
      }
      throw err;
    }

    return transactions.map((tx) => ({
      ...tx,
      suggestedCategory: this.suggestCategory(tx.description),
      externalHash: generateTransactionHash(tx),
    }));
  }

  async save(
    items: ImportPreviewItem[],
    userId: string,
    tenantId: string,
    qr: QueryRunner,
  ): Promise<Expense[]> {
    const saved: Expense[] = [];

    for (const item of items) {
      const paymentMethod = this.normalizePaymentMethod(item.paymentMethod);
      const externalHash = item.externalHash ?? generateTransactionHash(item);

      // Skip if already imported (deduplication via external_hash)
      const exists = await qr.manager.findOne(Expense, {
        where: { tenantId, externalHash },
      });
      if (exists) continue;

      const expense = qr.manager.create(Expense, {
        tenantId,
        userId,
        description: item.description,
        amount: item.amount,
        category: item.suggestedCategory,
        paymentMethod,
        year: item.year,
        month: item.month,
        day: item.day,
        paid: false,
        externalHash,
      });
      saved.push(await qr.manager.save(Expense, expense));
    }

    return saved;
  }

  // ── Heurística de categoria por palavras-chave ────────────────────────────
  private suggestCategory(desc: string): ExpenseCategory {
    const d = desc.toLowerCase();

    if (/supermercado|mercado|atacado|hortifruti|padaria|açougue|feira/i.test(d))
      return 'food';
    if (/restaurante|lanchonete|pizzaria|delivery|ifood|rappi|uber eats|hamburger/i.test(d))
      return 'food';
    if (/uber|99|taxi|ônibus|metrô|metro|gasolina|posto|combustível|estacionamento/i.test(d))
      return 'transport';
    if (/farmácia|farmacia|hospital|clínica|clinica|médico|medico|plano de saúde|saude/i.test(d))
      return 'health';
    if (/escola|faculdade|curso|livro|material escolar|educação|educacao/i.test(d))
      return 'education';
    if (/netflix|spotify|amazon|disney|youtube|hbo|globoplay|deezer|assinatura/i.test(d))
      return 'subscriptions';
    if (/aluguel|condomínio|condominio|água|luz|energia|gás|gas|internet|telefone/i.test(d))
      return 'housing';
    if (/roupa|calçado|calcado|loja|zara|renner|riachuelo/i.test(d))
      return 'clothing';
    if (/cinema|teatro|show|parque|viagem|hotel|resort|lazer/i.test(d))
      return 'leisure';

    return 'other';
  }

  private normalizePaymentMethod(method: string): PaymentMethod {
    const map: Record<string, PaymentMethod> = {
      pix:          'pix',
      credit_card:  'credit_card',
      debit_card:   'debit_card',
      cash:         'cash',
      bank_transfer:'bank_transfer',
    };
    return map[method] ?? 'pix';
  }
}
