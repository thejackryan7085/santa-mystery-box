/**
 * Formats a CSV cell safely against spreadsheet formula injection (=, +, -, @, tab)
 * and escapes quotes/newlines consistently.
 */
export function formatCsvCell(value: unknown): string {
  const str = value == null ? '' : String(value);
  const safe = /^[=+\-@\t]/.test(str) ? `'${str}` : str;
  const escaped = safe.replace(/"/g, '""');
  return /[",\r\n]/.test(escaped) ? `"${escaped}"` : escaped;
}
