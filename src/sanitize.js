/** @typedef {import('./types.js').EodRow} EodRow */

/** @param {unknown} v @returns {v is number} */
export function isFiniteNumber(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

/**
 * Map a raw provider row to the EodRow shape (values may still be invalid).
 * @param {any} r
 * @returns {any}
 */
function normalizeRow(r) {
  if (!r || typeof r !== 'object') return null;
  const rawDate = r.date ?? r.datetime ?? r.timestamp ?? r.t;
  const date = typeof rawDate === 'string' ? rawDate.slice(0, 10) : undefined;
  const num = (v) => (typeof v === 'string' && v.trim() !== '' ? Number(v) : v);
  const out = {
    date,
    open: num(r.open ?? r.o),
    high: num(r.high ?? r.h),
    low: num(r.low ?? r.l),
    close: num(r.close ?? r.c),
  };
  const vol = r.volume ?? r.v;
  if (vol !== undefined) out.volume = num(vol);
  return out;
}

/**
 * Pull the rows array out of the documented-or-common response envelopes.
 * @param {unknown} json
 * @returns {unknown[] | null}
 */
export function extractRows(json) {
  if (Array.isArray(json)) return json;
  if (json && typeof json === 'object') {
    for (const k of ['data', 'results', 'prices', 'rows']) {
      const v = /** @type {any} */ (json)[k];
      if (Array.isArray(v)) return v;
    }
  }
  return null;
}

/**
 * Drop invalid rows, sort strictly ascending, dedupe by date (keep last).
 * @param {unknown[]} rows
 * @returns {EodRow[]}
 */
export function sanitizeOhlcvRows(rows) {
  const cleaned = [];
  for (const raw of rows) {
    const row = normalizeRow(raw);
    if (!row || typeof row.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) continue;
    if (!isFiniteNumber(row.open) || !isFiniteNumber(row.high)) continue;
    if (!isFiniteNumber(row.low) || !isFiniteNumber(row.close)) continue;
    if ('volume' in row && row.volume != null && !isFiniteNumber(row.volume)) continue;
    if (row.volume == null) delete row.volume;
    cleaned.push(row);
  }
  cleaned.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const byDate = new Map();
  for (const row of cleaned) byDate.set(row.date, row);
  return [...byDate.values()];
}
