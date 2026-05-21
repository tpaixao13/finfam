export type ImportPaymentMethod =
  | 'pix'
  | 'credit_card'
  | 'debit_card'
  | 'cash'
  | 'bank_transfer';

export interface BankTransaction {
  day: number;
  month: number;
  year: number;
  description: string;
  /** Sempre positivo (R$) */
  amount: number;
  paymentMethod: ImportPaymentMethod;
}

export class ImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ImportError';
  }
}
