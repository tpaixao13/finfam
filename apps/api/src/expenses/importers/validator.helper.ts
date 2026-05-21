import { BankTransaction } from './types';
import { ImportError } from './types';

export function validateTransaction(tx: Partial<BankTransaction>, index: number): BankTransaction {
  if (!tx.description || tx.description.trim().length === 0)
    throw new ImportError(`Transação #${index + 1}: descrição vazia`);
  if (tx.amount == null || isNaN(tx.amount) || tx.amount <= 0)
    throw new ImportError(`Transação #${index + 1}: valor inválido (${tx.amount})`);
  if (!tx.day || tx.day < 1 || tx.day > 31)
    throw new ImportError(`Transação #${index + 1}: dia inválido (${tx.day})`);
  if (!tx.month || tx.month < 1 || tx.month > 12)
    throw new ImportError(`Transação #${index + 1}: mês inválido (${tx.month})`);
  if (!tx.year || tx.year < 2000 || tx.year > 2100)
    throw new ImportError(`Transação #${index + 1}: ano inválido (${tx.year})`);

  return tx as BankTransaction;
}
