/**
 * Format a numeric amount or price string with thousands commas (e.g., 5000 -> "5,000").
 */
export function formatAmount(val: number | string | undefined | null): string {
  if (val === undefined || val === null || val === '') return '0';
  const num =
    typeof val === 'number'
      ? val
      : parseFloat(String(val).replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(num)) return String(val);
  return Math.round(num).toLocaleString('en-US');
}

/**
 * Format an amount or price string with the Taka prefix (e.g., 5000 -> "৳5,000").
 */
export function formatTaka(val: number | string | undefined | null): string {
  const s = String(val ?? '').trim();
  if (!s) return '৳0';
  return `৳${formatAmount(s)}`;
}
