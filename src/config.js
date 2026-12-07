// Connector configuration for the EOD price feed.
// Set EOD_CONNECTOR_ID to the id of your licensed market data REST connector.
// When empty, the first REST connector returned by connectors.list() is used.
// Adjust EOD_PATH / query names here if your connector documents different ones.

export const EOD_CONNECTOR_ID = '';
export const EOD_PATH = '/eod';
export const DEFAULT_SYMBOL = 'AAPL';
export const DEFAULT_RANGE = '6M';
/** Days after which the last bar is flagged stale. */
export const STALE_AFTER_DAYS = 5;

/** @type {{key:string,label:string}[]} */
export const RANGE_OPTIONS = [
  { key: '1M', label: '1M' },
  { key: '3M', label: '3M' },
  { key: '6M', label: '6M' },
  { key: 'YTD', label: 'YTD' },
  { key: '1Y', label: '1Y' },
  { key: '5Y', label: '5Y' },
];
