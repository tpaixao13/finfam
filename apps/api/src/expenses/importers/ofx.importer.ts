/**
 * Parser OFX — cobre Itaú, Bradesco, Santander, BB, Caixa, Nubank (NuConta),
 * Banco Inter, BTG, XP, Sicoob, Sicredi e qualquer banco que exporte OFX.
 *
 * Suporta:
 *   • OFX SGML (versões 1.x — sem tags de fechamento nas folhas)
 *   • OFX XML  (versões 2.x — XML válido)
 *
 * Importa apenas saídas (TRNAMT < 0). Entradas são ignoradas.
 */
import { parseStringPromise } from 'xml2js';
import { BankTransaction, ImportPaymentMethod, ImportError } from './types';

// ── Mapeamento TRNTYPE → método de pagamento ─────────────────────────────────
const TRNTYPE_PAYMENT: Record<string, ImportPaymentMethod> = {
  POS:         'debit_card',
  DEBIT:       'debit_card',
  ATM:         'debit_card',
  CHECK:       'debit_card',
  PAYMENT:     'pix',
  XFER:        'pix',
  CASH:        'cash',
  DIRECTDEBIT: 'pix',
  REPEATPMT:   'pix',
  OTHER:       'pix',
};

// Tipos que representam ENTRADAS — sempre ignorados
const INCOME_TYPES = new Set(['CREDIT', 'INT', 'DIV', 'DEP', 'DIRECTDEP']);

const YEAR_RE  = /^(\d{4})(\d{2})(\d{2})/;
const FIELD_RE = /<([A-Z0-9]+)>\s*([^\n<]+)/g;  // SGML: <TAG>value

function decode(buffer: Buffer): string {
  for (const enc of ['utf8', 'latin1'] as const) {
    try {
      const s = buffer.toString(enc);
      return s.charCodeAt(0) === 0xfeff ? s.slice(1) : s;
    } catch { continue; }
  }
  return buffer.toString('latin1');
}

function parseOfxDate(dtstr: string): { day: number; month: number; year: number } | null {
  const m = YEAR_RE.exec(dtstr.trim());
  if (!m) return null;
  return { year: +m[1], month: +m[2], day: +m[3] };
}

function paymentFrom(trntype: string, memo: string): ImportPaymentMethod {
  if (memo.toLowerCase().includes('pix')) return 'pix';
  return TRNTYPE_PAYMENT[trntype.toUpperCase()] ?? 'pix';
}

function buildTransaction(
  fields: Record<string, string>,
): BankTransaction | null {
  const amtStr = (fields['TRNAMT'] ?? '0').replace(',', '.');
  const amount = parseFloat(amtStr);
  if (isNaN(amount) || amount >= 0) return null; // ignora entradas

  const trntype = (fields['TRNTYPE'] ?? 'OTHER').trim().toUpperCase();
  if (INCOME_TYPES.has(trntype)) return null;

  const dtstr = fields['DTPOSTED'] ?? fields['DTTRADE'] ?? '';
  const date  = parseOfxDate(dtstr);
  if (!date) return null;

  let desc = (fields['MEMO'] ?? fields['NAME'] ?? '').trim();
  // Remove código de referência comum ex: "SUPERMERCADO #123456"
  desc = desc.replace(/\s*#\d{6,}$/, '').trim();
  if (!desc) return null;

  return {
    ...date,
    description: desc,
    amount: Math.abs(amount),
    paymentMethod: paymentFrom(trntype, desc),
  };
}

// ── SGML (OFX 1.x) ───────────────────────────────────────────────────────────
function parseSgml(content: string): BankTransaction[] {
  const transactions: BankTransaction[] = [];
  const blockRe = /<STMTTRN>(.*?)<\/STMTTRN>/gis;
  let blockMatch: RegExpExecArray | null;

  while ((blockMatch = blockRe.exec(content)) !== null) {
    const block  = blockMatch[1];
    const fields: Record<string, string> = {};
    let fieldMatch: RegExpExecArray | null;

    // Reset lastIndex para cada bloco
    FIELD_RE.lastIndex = 0;
    while ((fieldMatch = FIELD_RE.exec(block)) !== null) {
      fields[fieldMatch[1].toUpperCase()] = fieldMatch[2].trim();
    }

    const tx = buildTransaction(fields);
    if (tx) transactions.push(tx);
  }

  return transactions;
}

// ── XML (OFX 2.x) ────────────────────────────────────────────────────────────
async function parseXml(content: string): Promise<BankTransaction[]> {
  const transactions: BankTransaction[] = [];

  // Remove prefixos de namespace que alguns bancos incluem
  const cleaned = content.replace(/<(\/?)\w+:/g, '<$1');

  let parsed: unknown;
  try {
    parsed = await parseStringPromise(cleaned, {
      explicitArray: false,
      ignoreAttrs: true,
    });
  } catch {
    return [];
  }

  // Navega até os blocos STMTTRN independente da estrutura do XML
  function findStmttrn(node: unknown): void {
    if (!node || typeof node !== 'object') return;
    const obj = node as Record<string, unknown>;

    if ('STMTTRN' in obj) {
      const raw = obj['STMTTRN'];
      const items = Array.isArray(raw) ? raw : [raw];
      for (const item of items) {
        if (!item || typeof item !== 'object') continue;
        const fields: Record<string, string> = {};
        for (const [k, v] of Object.entries(item as Record<string, unknown>)) {
          if (typeof v === 'string') fields[k.toUpperCase()] = v.trim();
        }
        const tx = buildTransaction(fields);
        if (tx) transactions.push(tx);
      }
    }

    for (const v of Object.values(obj)) findStmttrn(v);
  }

  findStmttrn(parsed);
  return transactions;
}

function deduplicate(txs: BankTransaction[]): BankTransaction[] {
  const seen = new Set<string>();
  return txs.filter((t) => {
    const key = `${t.day}-${t.month}-${t.year}-${t.description}-${t.amount}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export async function parseOfx(fileBuffer: Buffer): Promise<BankTransaction[]> {
  const content = decode(fileBuffer).trim();

  let transactions: BankTransaction[];

  const isXml = /^<\?xml/i.test(content) || /^<OFX>/i.test(content);

  if (isXml) {
    transactions = await parseXml(content);
  } else {
    transactions = parseSgml(content);
    // Fallback para XML se SGML não encontrou nada
    if (transactions.length === 0) {
      transactions = await parseXml(content);
    }
  }

  if (transactions.length === 0) {
    throw new ImportError(
      'Nenhuma transação encontrada no arquivo OFX. Verifique se o arquivo é válido.',
    );
  }

  return deduplicate(transactions).sort(
    (a, b) => a.month !== b.month ? a.month - b.month : a.day - b.day,
  );
}
