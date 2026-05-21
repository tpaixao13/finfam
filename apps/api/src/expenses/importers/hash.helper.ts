import { createHash } from 'crypto';
import { BankTransaction } from './types';

/**
 * Deterministic SHA-256 fingerprint for a bank transaction.
 * Used as external_hash to prevent duplicate imports.
 */
export function generateTransactionHash(tx: BankTransaction): string {
  const key = `${tx.year}-${tx.month}-${tx.day}|${tx.description.trim()}|${tx.amount}`;
  return createHash('sha256').update(key).digest('hex');
}
