/** @typedef {import('./types.js').EodRow} EodRow */
/** @typedef {import('./types.js').Summary} Summary */

/**
 * Summary statistics. Returns raw numbers only.
 * @param {EodRow[]} rows non-empty, ascending
 * @returns {Summary | null}
 */
export function summarize(rows) {
  if (!rows.length) return null;
  const first = rows[0];
  const lastRow = rows[rows.length - 1];
  let high = -Infinity;
  let low = Infinity;
  for (const r of rows) {
    if (r.high > high) high = r.high;
    if (r.low < low) low = r.low;
  }
  const change = lastRow.close - first.close;
  const changePct = first.close !== 0 ? (change / first.close) * 100 : 0;
  return { last: lastRow.close, change, changePct, high, low, lastDate: lastRow.date };
}

/**
 * Whole days between a YYYY-MM-DD date and now.
 * @param {string} ymd
 * @param {Date} [now]
 * @returns {number}
 */
export function daysSince(ymd, now = new Date()) {
  const t = Date.parse(ymd);
  if (!Number.isFinite(t)) return 0;
  return Math.floor((now.getTime() - t) / 86400000);
}
