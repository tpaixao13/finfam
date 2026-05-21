/**
 * Parser Nubank CSV — fatura do cartão de crédito.
 *
 * Formatos suportados:
 *   Formato A (fatura cartão — mais comum):
 *     date,category,title,amount
 *     2026-04-15,supermarket,SUPERMERCADO,150.0
 *
 *   Formato B (NuConta / extrato):
 *     "Data","Valor","Identificador","Descrição"
 *     "15/04/2026","-150,00","abc","SUPERMERCADO"
 *
 * Em ambos, importa apenas saídas (amount > 0 no A; amount < 0 no B).
 */
import { BankTransaction, ImportError } from './types';

function decode(buffer: Buffer): string {
  // Tenta UTF-8 com BOM, UTF-8, Latin-1
  const encodings = ['utf8', 'latin1'] as const;
  for (const enc of encodings) {
    try {
      const s = buffer.toString(enc);
      // Remove BOM se presente
      return s.charCodeAt(0) === 0xfeff ? s.slice(1) : s;
    } catch {
      continue;
    }
  }
  return buffer.toString('latin1');
}

function parseDate(s: string): { day: number; month: number; year: number } | null {
  const clean = s.trim();

  // YYYY-MM-DD
  const isoMatch = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    return { year: +isoMatch[1], month: +isoMatch[2], day: +isoMatch[3] };
  }

  // DD/MM/YYYY ou DD/MM/YY
  const brMatch = clean.match(/^(\d{2})\/(\d{2})\/(\d{2,4})$/);
  if (brMatch) {
    const year = brMatch[3].length === 2 ? 2000 + +brMatch[3] : +brMatch[3];
    return { day: +brMatch[1], month: +brMatch[2], year };
  }

  return null;
}

function toFloat(s: string): number | null {
  const clean = s.trim();
  if (!clean) return null;
  try {
    if (clean.includes(',')) {
      // Formato brasileiro: 1.234,56
      return parseFloat(clean.replace(/\./g, '').replace(',', '.'));
    }
    return parseFloat(clean);
  } catch {
    return null;
  }
}

/** Parseia um CSV simples respeitando aspas e separadores */
function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseNubankCsv(fileBuffer: Buffer): BankTransaction[] {
  const content = decode(fileBuffer);
  const lines = content.split(/\r?\n/).filter((l) => l.trim());

  if (lines.length < 2) throw new ImportError('Arquivo CSV vazio ou inválido');

  const rawHeaders = parseCsvLine(lines[0]);
  const headers = rawHeaders.map((h) => h.toLowerCase().replace(/['"]/g, '').trim());

  const transactions: BankTransaction[] = [];

  // ── Formato A: date, category, title, amount ────────────────────────────────
  if (headers.includes('title') && headers.includes('amount')) {
    const idxDate   = headers.indexOf('date');
    const idxTitle  = headers.indexOf('title');
    const idxAmount = headers.indexOf('amount');

    for (let i = 1; i < lines.length; i++) {
      const cells = parseCsvLine(lines[i]);
      if (cells.length <= Math.max(idxDate, idxTitle, idxAmount)) continue;

      const date   = parseDate(cells[idxDate] ?? '');
      const amount = toFloat(cells[idxAmount] ?? '');
      const desc   = cells[idxTitle]?.replace(/^"|"$/g, '').trim() ?? '';

      if (!date || amount === null || !desc) continue;
      if (amount <= 0) continue; // reembolso — ignora

      transactions.push({
        ...date,
        description: desc,
        amount,
        paymentMethod: 'credit_card',
      });
    }

  // ── Formato B: Data, Valor, Identificador, Descrição ────────────────────────
  } else if (
    headers.some((h) => h.includes('descri') || h === 'descrição')
  ) {
    const idxDate  = headers.findIndex((h) => h === 'data');
    const idxValor = headers.findIndex((h) => h === 'valor');
    const idxDesc  = headers.findIndex((h) => h.includes('descri'));

    if (idxDate < 0 || idxValor < 0 || idxDesc < 0) {
      throw new ImportError('Cabeçalho CSV Nubank não reconhecido');
    }

    for (let i = 1; i < lines.length; i++) {
      const cells = parseCsvLine(lines[i]);
      if (cells.length <= Math.max(idxDate, idxValor, idxDesc)) continue;

      const date   = parseDate(cells[idxDate] ?? '');
      const amount = toFloat(cells[idxValor] ?? '');
      const desc   = cells[idxDesc]?.replace(/^"|"$/g, '').trim() ?? '';

      if (!date || amount === null || !desc) continue;
      if (amount >= 0) continue; // entrada — ignora

      transactions.push({
        ...date,
        description: desc,
        amount: Math.abs(amount),
        paymentMethod: 'credit_card',
      });
    }

  // ── Formato genérico: tenta detectar data + valor ───────────────────────────
  } else {
    for (let i = 1; i < lines.length; i++) {
      const cells = parseCsvLine(lines[i]);
      if (cells.length < 2) continue;

      // Última célula numérica não-zero como valor
      let amount: number | null = null;
      for (let j = cells.length - 1; j >= 0; j--) {
        const v = toFloat(cells[j] ?? '');
        if (v !== null && v !== 0) { amount = v; break; }
      }
      if (amount === null || amount <= 0) continue;

      const date = parseDate(cells[0] ?? '');
      const desc = cells.slice(1, cells.length - 1)
        .filter(Boolean).join(' ').trim();
      if (!date || !desc) continue;

      transactions.push({
        ...date,
        description: desc,
        amount,
        paymentMethod: 'credit_card',
      });
    }
  }

  return transactions.sort((a, b) =>
    a.month !== b.month ? a.month - b.month : a.day - b.day,
  );
}
