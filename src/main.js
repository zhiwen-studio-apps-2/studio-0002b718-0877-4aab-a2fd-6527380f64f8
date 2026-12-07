import './styles.css';
import { DEFAULT_RANGE, DEFAULT_SYMBOL, RANGE_OPTIONS, STALE_AFTER_DAYS } from './config.js';
import { daysSince, summarize } from './analytics.js';
import { mountChart } from './chart.js';
import { fetchEod, getConnectors } from './data.js';
import { broadcastInstrument, initFdc3 } from './fdc3.js';
import { formatChange, formatDate, formatPct, formatPrice } from './format.js';
import { isYmd, resolveRange } from './ranges.js';

/** @typedef {import('./types.js').DateRange} DateRange */

const $ = (id) => document.getElementById(id);

const panels = {
  loading: $('state-loading'),
  empty: $('state-empty'),
  error: $('state-error'),
  connect: $('state-connect'),
  data: $('state-data'),
};

function showState(state) {
  Object.entries(panels).forEach(([key, el]) => el.classList.toggle('is-visible', key === state));
}

// Initial state before any async work
showState('loading');

const el = {
  ticker: $('ticker'), name: $('name'), price: $('price'), chg: $('chg'), stale: $('stale'),
  share: $('share'), ranges: $('ranges'), chart: $('chart'),
  tip: $('tip'), tipDate: $('tip-date'), tipClose: $('tip-close'), tipVol: $('tip-vol'),
  from: $('from'), to: $('to'), apply: $('apply'), footMsg: $('foot-msg'),
  errorTitle: $('error-title'), errorSub: $('error-sub'),
  emptyAction: $('empty-action'), errorRetry: $('error-retry'), connectRetry: $('connect-retry'),
};

const state = {
  symbol: DEFAULT_SYMBOL,
  name: '',
  rangeKey: DEFAULT_RANGE, // preset key or 'custom'
  /** @type {DateRange} */
  range: resolveRange(DEFAULT_RANGE),
  reqId: 0,
};

/** @type {ReturnType<typeof mountChart> | null} */
let chartHandle = null;

function destroyChart() {
  if (chartHandle) {
    chartHandle.destroy();
    chartHandle = null;
  }
}

// ---------- Header / controls ----------

function renderHeader(summary) {
  el.ticker.textContent = state.symbol;
  el.name.textContent = state.name;
  el.price.textContent = summary ? formatPrice(summary.last) : '–';
  el.chg.textContent = summary ? `${formatChange(summary.change)} (${formatPct(summary.changePct)})` : '–';
  el.chg.classList.toggle('up', !!summary && summary.change > 0);
  el.chg.classList.toggle('down', !!summary && summary.change < 0);
  const stale = !!summary && daysSince(summary.lastDate) > STALE_AFTER_DAYS;
  el.stale.classList.toggle('is-visible', stale);
  el.stale.title = summary ? `Last close ${formatDate(summary.lastDate)}` : '';
}

function renderRangeButtons() {
  el.ranges.replaceChildren();
  RANGE_OPTIONS.forEach((opt) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'range-btn';
    b.dataset.key = opt.key;
    b.textContent = opt.label;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => setPreset(opt.key));
    el.ranges.append(b);
  });
}

function syncControls() {
  el.ranges.querySelectorAll('.range-btn').forEach((b) => {
    const on = b.dataset.key === state.rangeKey;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  el.from.value = state.range.from;
  el.to.value = state.range.to;
  el.from.max = state.range.to;
  el.to.min = state.range.from;
}

function setPreset(key) {
  state.rangeKey = key;
  state.range = resolveRange(key);
  el.footMsg.textContent = '';
  syncControls();
  load();
}

function applyCustom() {
  const from = el.from.value;
  const to = el.to.value;
  if (!isYmd(from) || !isYmd(to)) {
    el.footMsg.textContent = 'Pick both dates';
    return;
  }
  if (from > to) {
    el.footMsg.textContent = 'Start must be before end';
    return;
  }
  el.footMsg.textContent = '';
  state.rangeKey = 'custom';
  state.range = { from, to };
  syncControls();
  load();
}

// ---------- Data load ----------

function showError(title, sub) {
  el.errorTitle.textContent = title;
  el.errorSub.textContent = sub;
  showState('error');
}

function handleFailure(error) {
  const code = error && error.code;
  if (code === 'ERROR_STUDIO_CONNECTORS_UNAVAILABLE') {
    showError('Open in HERE Enterprise Browser', 'Prices are loaded through connectors, which are only available there.');
  } else if (code === 'ERROR_STUDIO_CONNECTOR_USER_NOT_AUTHORIZED') {
    showState('connect');
  } else if (code === 'ERROR_STUDIO_CONNECTORS_NOT_ENABLED') {
    showError("Connectors aren't set up", 'This app is not set up to use connectors.');
  } else if (code === 'ERROR_STUDIO_CONNECTOR_NOT_ASSIGNED') {
    showError('No access', "You don't have access to the market data connector.");
  } else if (code === 'ERROR_STUDIO_CONNECTOR_RESPONSE_TOO_LARGE') {
    showError('Too much data', 'Choose a shorter time range and try again.');
  } else if (code === 'APP_NO_CONNECTOR') {
    showError('No data source', 'No market data connector is available to you.');
  } else {
    showError("Couldn't load prices", 'Something went wrong fetching end-of-day data. Please retry.');
  }
}

async function load() {
  const id = ++state.reqId;
  destroyChart(); // major parameter change: always recreate
  showState('loading');
  renderHeader(null);

  try {
    await getConnectors();
  } catch (e) {
    if (id === state.reqId) handleFailure(e);
    return;
  }

  let rows;
  try {
    rows = await fetchEod(state.symbol, state.range);
  } catch (e) {
    if (id === state.reqId) handleFailure(e);
    return;
  }
  if (id !== state.reqId) return; // superseded by a newer request

  const summary = summarize(rows);
  if (!summary) {
    showState('empty');
    return;
  }

  renderHeader(summary);
  showState('data'); // chart is created only once its container is visible
  chartHandle = mountChart(el.chart, rows, {
    tip: el.tip, tipDate: el.tipDate, tipClose: el.tipClose, tipVol: el.tipVol,
    showVolume: true,
  });
}

// ---------- Wiring ----------

function onInstrument(inst) {
  if (inst.ticker === state.symbol) return; // duplicate-context guard
  state.symbol = inst.ticker;
  state.name = inst.name;
  load();
}

// FDC3 listeners register first, before any async work
initFdc3(onInstrument);

renderRangeButtons();
syncControls();
renderHeader(null);

el.apply.addEventListener('click', applyCustom);
[el.from, el.to].forEach((i) => i.addEventListener('keydown', (e) => { if (e.key === 'Enter') applyCustom(); }));
el.share.addEventListener('click', () => {
  const sent = broadcastInstrument(state.symbol, state.name);
  el.footMsg.textContent = sent ? `Shared ${state.symbol}` : 'Linking unavailable here';
});
el.emptyAction.addEventListener('click', () => setPreset('1Y'));
el.errorRetry.addEventListener('click', load);
el.connectRetry.addEventListener('click', load);

// Theme: re-apply chart colours on OS or platform theme change
const reTheme = () => { if (chartHandle) chartHandle.applyTheme(); };
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', reTheme);
new MutationObserver(reTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

load();
