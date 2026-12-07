/**
 * FDC3 wiring via window.fdc3 only. Listeners are registered at init, before any async work.
 * Broadcasts happen only from explicit user actions (never from listener callbacks).
 */

const TICKER_RE = /^[A-Za-z0-9.\-^=]{1,15}$/;

/**
 * @param {any} context
 * @returns {{ticker:string,name:string} | null}
 */
export function parseInstrument(context) {
  const ticker = context && context.id && context.id.ticker;
  if (typeof ticker !== 'string' || !TICKER_RE.test(ticker)) return null;
  const name = context && typeof context.name === 'string' ? context.name.slice(0, 60) : '';
  return { ticker: ticker.toUpperCase(), name };
}

/**
 * @param {(inst:{ticker:string,name:string}) => void} onInstrument
 */
export function initFdc3(onInstrument) {
  if (typeof window.fdc3 === 'undefined') return;

  const handle = (context) => {
    try {
      const inst = parseInstrument(context);
      if (inst) onInstrument(inst);
    } catch {
      // callback errors must not break the widget
    }
  };

  try {
    window.fdc3.addContextListener('fdc3.instrument', handle);
  } catch {}
  try {
    window.fdc3.addIntentListener('ViewChart', handle);
  } catch {}
}

/**
 * Broadcast the current instrument (call from a user action only).
 * @param {string} ticker
 * @param {string} name
 * @returns {boolean} whether a broadcast was attempted
 */
export function broadcastInstrument(ticker, name) {
  if (typeof window.fdc3 === 'undefined') return false;
  try {
    const ctx = { type: 'fdc3.instrument', id: { ticker } };
    if (name) ctx.name = name;
    window.fdc3.broadcast(ctx);
    return true;
  } catch {
    return false;
  }
}
