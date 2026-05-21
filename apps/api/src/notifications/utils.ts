const TELEGRAM_MAX_LENGTH = 4000;

const HTML_ESCAPE: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
};

export function escapeHtml(text: string): string {
  return text.replace(/[&<>]/g, (ch) => HTML_ESCAPE[ch]);
}

export function trimMessage(text: string): string {
  if (text.length <= TELEGRAM_MAX_LENGTH) return text;
  const suffix = '\n…(mensagem truncada)';
  return text.slice(0, TELEGRAM_MAX_LENGTH - suffix.length) + suffix;
}
