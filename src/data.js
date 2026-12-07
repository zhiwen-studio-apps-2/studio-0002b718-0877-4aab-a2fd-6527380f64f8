import { connect } from '@here-io/studio';
import { EOD_CONNECTOR_ID, EOD_PATH } from './config.js';
import { extractRows, sanitizeOhlcvRows } from './sanitize.js';

/** @typedef {import('./types.js').EodRow} EodRow */
/** @typedef {import('./types.js').DateRange} DateRange */

/** @type {Promise<any> | null} */
let connectionPromise = null;

/** Connect once; a failed attempt is retried on the next call. */
export function getConnectors() {
  if (!connectionPromise) {
    connectionPromise = connect().catch((e) => {
      connectionPromise = null;
      throw e;
    });
  }
  return connectionPromise;
}

/**
 * @param {any} connectors
 * @returns {Promise<{connectorId:string,name:string}>}
 */
async function pickConnector(connectors) {
  const list = await connectors.list();
  const rest = list.filter((c) => c.kind === 'rest');
  const chosen = EOD_CONNECTOR_ID
    ? rest.find((c) => c.connectorId === EOD_CONNECTOR_ID)
    : rest[0];
  if (!chosen) {
    const err = new Error('No market data connector is available');
    /** @type {any} */ (err).code = 'APP_NO_CONNECTOR';
    throw err;
  }
  return chosen;
}

/**
 * Fetch and sanitize EOD rows for a symbol and date range.
 * @param {string} symbol
 * @param {DateRange} range
 * @returns {Promise<EodRow[]>}
 */
export async function fetchEod(symbol, range) {
  const connectors = await getConnectors();
  const connector = await pickConnector(connectors);
  const response = await connectors.fetch(connector.connectorId, EOD_PATH, {
    query: { symbol: String(symbol), date_from: range.from, date_to: range.to },
  });
  if (!response.ok) {
    const err = new Error(`Market data request failed (HTTP ${response.status})`);
    /** @type {any} */ (err).code = 'APP_HTTP_ERROR';
    throw err;
  }
  const json = await response.json();
  const rows = extractRows(json);
  if (!rows) {
    const err = new Error('Unexpected response from the market data connector');
    /** @type {any} */ (err).code = 'APP_BAD_SHAPE';
    throw err;
  }
  return sanitizeOhlcvRows(rows).filter((r) => r.date >= range.from && r.date <= range.to);
}
