/**
 * Parser do extrato de conta corrente C6 Bank (PDF).
 *
 * Usa pdf-parse para extrair texto e aplica regex para identificar
 * as linhas de transação:
 *   DD/MM DD/MM <Tipo> <Descrição> -R$ X,XX
 *
 * Tipos de saída suportados:
 *   "Débito de Cartão" → debit_card
 *   "Saída PIX"        → pix
 *   "Pagamento"        → pix
 */
import pdfParse from 'pdf-parse';
import { BankTransaction, ImportPaymentMethod, ImportError } from './types';

const TIPO_PAYMENT: Record<string, ImportPaymentMethod> = {
  'Débito de Cartão': 'debit_card',
  'Saída PIX':        'pix',
  Pagamento:          'pix',
};

// Linha: DD/MM DD/MM <Tipo> <Desc> -R$ X,XX
// Aceita também o formato sem data contábil: DD/MM <Tipo> <Desc> -R$ X,XX
const LINE_RE = /^(\d{2})\/(\d{2})\s+(?:\d{2}\/\d{2}\s+)?(.+?)\s+-R\$\s*([\d.]+,\d{2})\s*$/;

// Descrições que representam pagamento de fatura — ignora
const SKIP_RE = /PGTO FAT CARTAO|PAGAMENTO DE FATURA|PAGAMENTO FATURA/i;

// Detecta o ano no texto do PDF (ex: "01/2026" ou "2026")
const YEAR_RE = /\b(20\d{2})\b/;

function toFloat(s: string): number {
  return parseFloat(s.replace(/\./g, '').replace(',', '.'));
}

function parseLine(
  line: string,
  year: number,
): BankTransaction | null {
  const m = LINE_RE.exec(line.trim());
  if (!m) return null;

  const day    = +m[1];
  const month  = +m[2];
  const middle = m[3]; // "Tipo Descrição" combinados
  const amtStr = m[4];

  let tipo        = '';
  let description = '';

  for (const t of Object.keys(TIPO_PAYMENT)) {
    if (middle.startsWith(t)) {
      tipo        = t;
      description = middle.slice(t.length).trim();
      break;
    }
  }

  // Tenta detectar tipo sem correspondência exata (descrição começando pelo tipo)
  if (!tipo) {
    for (const t of Object.keys(TIPO_PAYMENT)) {
      const norm = t.toLowerCase();
      if (middle.toLowerCase().startsWith(norm)) {
        tipo        = t;
        description = middle.slice(t.length).trim();
        break;
      }
    }
  }

  if (!tipo) return null;
  if (SKIP_RE.test(description)) return null;

  const amount = toFloat(amtStr);
  if (amount <= 0) return null;

  return {
    day,
    month,
    year,
    description: description || middle,
    amount,
    paymentMethod: TIPO_PAYMENT[tipo],
  };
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

export async function parseC6Pdf(
  fileBuffer: Buffer,
  refYear?: number,
): Promise<BankTransaction[]> {
  let pdfData: { text: string };
  try {
    pdfData = await pdfParse(fileBuffer);
  } catch (err) {
    throw new ImportError(
      `Não foi possível ler o PDF: ${err instanceof Error ? err.message : 'erro desconhecido'}`,
    );
  }

  const fullText = pdfData.text;
  if (!fullText.trim()) {
    throw new ImportError('PDF sem texto extraível. Verifique se o arquivo não está protegido.');
  }

  // Detecta o ano no cabeçalho do PDF
  const yearMatch = YEAR_RE.exec(fullText.split('\n').slice(0, 10).join(' '));
  const year = yearMatch ? +yearMatch[1] : (refYear ?? new Date().getFullYear());

  const transactions: BankTransaction[] = [];

  for (const line of fullText.split('\n')) {
    const tx = parseLine(line, year);
    if (tx) transactions.push(tx);
  }

  if (transactions.length === 0) {
    throw new ImportError(
      'Nenhuma transação encontrada no PDF. ' +
      'Verifique se é um extrato C6 Bank válido ou se o arquivo está protegido por senha.',
    );
  }

  return deduplicate(transactions).sort(
    (a, b) => a.month !== b.month ? a.month - b.month : a.day - b.day,
  );
}
