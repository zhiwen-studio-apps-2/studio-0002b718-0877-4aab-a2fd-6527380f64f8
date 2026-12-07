/** @param {unknown} v @returns {v is number} */
const ok = (v) => typeof v === 'number' && isFinite(v);

/** @param {unknown} v @returns {string} */
export function formatPrice(v) {
  if (!ok(v)) return '–';
  return v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** @param {unknown} v @returns {string} */
export function formatChange(v) {
  if (!ok(v)) return '–';
  return (v > 0 ? '+' : '') + v.toFixed(2);
}

/** @param {unknown} v @returns {string} */
export function formatPct(v) {
  if (!ok(v)) return '–';
  return (v > 0 ? '+' : '') + v.toFixed(2) + '%';
}

/** @param {unknown} v @returns {string} */
export function formatVolume(v) {
  if (!ok(v)) return '';
  const a = Math.abs(v);
  if (a >= 1e9) return (v / 1e9).toFixed(2) + 'B';
  if (a >= 1e6) return (v / 1e6).toFixed(2) + 'M';
  if (a >= 1e3) return (v / 1e3).toFixed(1) + 'K';
  return v.toFixed(0);
}

/** @param {string} ymd @returns {string} */
export function formatDate(ymd) {
  const t = Date.parse(ymd);
  if (!isFinite(t)) return '';
  return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}
