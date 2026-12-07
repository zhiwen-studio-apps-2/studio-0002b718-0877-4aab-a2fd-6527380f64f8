/**
 * @typedef {Object} EodRow
 * @property {string} date   YYYY-MM-DD
 * @property {number} open
 * @property {number} high
 * @property {number} low
 * @property {number} close
 * @property {number} [volume]
 */

/**
 * @typedef {Object} DateRange
 * @property {string} from  YYYY-MM-DD
 * @property {string} to    YYYY-MM-DD
 */

/**
 * @typedef {Object} Summary
 * @property {number} last        last close
 * @property {number} change      absolute change over the range
 * @property {number} changePct   percent change over the range (e.g. 1.5 = 1.5%)
 * @property {number} high        highest high
 * @property {number} low         lowest low
 * @property {string} lastDate    YYYY-MM-DD
 */

export {};
