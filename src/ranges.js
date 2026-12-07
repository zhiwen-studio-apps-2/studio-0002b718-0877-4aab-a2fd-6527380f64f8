/** @typedef {import('./types.js').DateRange} DateRange */

/**
 * @param {Date} d
 * @returns {string} YYYY-MM-DD (UTC)
 */
export function toYmd(d) {
  return d.toISOString().slice(0, 10);
}

/**
 * Resolve a preset key to a date range ending today.
 * @param {string} key
 * @param {Date} [now]
 * @returns {DateRange}
 */
export function resolveRange(key, now = new Date()) {
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const from = new Date(to);
  switch (key) {
    case '1M': from.setUTCMonth(from.getUTCMonth() - 1); break;
    case '3M': from.setUTCMonth(from.getUTCMonth() - 3); break;
    case '6M': from.setUTCMonth(from.getUTCMonth() - 6); break;
    case 'YTD': from.setUTCMonth(0, 1); break;
    case '5Y': from.setUTCFullYear(from.getUTCFullYear() - 5); break;
    case '1Y':
    default: from.setUTCFullYear(from.getUTCFullYear() - 1); break;
  }
  return { from: toYmd(from), to: toYmd(to) };
}

/**
 * @param {string} v
 * @returns {boolean}
 */
export function isYmd(v) {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v));
}
