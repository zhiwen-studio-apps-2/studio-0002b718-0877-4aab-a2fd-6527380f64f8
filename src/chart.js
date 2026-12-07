import { AreaSeries, HistogramSeries, createChart, CrosshairMode } from 'lightweight-charts';
import { formatDate, formatPrice, formatVolume } from './format.js';

/** @typedef {import('./types.js').EodRow} EodRow */

function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** Convert #rgb/#rrggbb to rgba(); returns the input unchanged if not hex. */
function withAlpha(color, alpha) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color);
  if (!m) return color;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function themeOptions() {
  return {
    layout: {
      background: { color: 'transparent' },
      textColor: cssVar('--color-text-muted'),
      fontFamily: 'inherit',
      attributionLogo: false,
    },
    grid: {
      vertLines: { color: withAlpha(cssVar('--chart-grid'), 0.5) },
      horzLines: { color: cssVar('--chart-grid') },
    },
    rightPriceScale: { borderColor: cssVar('--chart-grid') },
    timeScale: { borderColor: cssVar('--chart-grid') },
    crosshair: {
      mode: CrosshairMode.Magnet,
      vertLine: { color: cssVar('--chart-inactive'), labelBackgroundColor: cssVar('--color-primary') },
      horzLine: { color: cssVar('--chart-inactive'), labelBackgroundColor: cssVar('--color-primary') },
    },
  };
}

function areaOptions() {
  const line = cssVar('--chart-line');
  return {
    lineColor: line,
    topColor: withAlpha(line, 0.32),
    bottomColor: withAlpha(line, 0),
    lineWidth: 2,
    priceLineVisible: false,
    crosshairMarkerBackgroundColor: cssVar('--chart-dot-fill'),
    crosshairMarkerBorderColor: cssVar('--chart-dot-stroke'),
  };
}

function volumeOptions() {
  return { color: withAlpha(cssVar('--chart-line-secondary'), 0.35) };
}

/**
 * Create a fresh chart. Callers destroy the previous instance first.
 * @param {HTMLElement} container
 * @param {EodRow[]} rows non-empty, ascending
 * @param {{tip:HTMLElement, tipDate:HTMLElement, tipClose:HTMLElement, tipVol:HTMLElement, showVolume:boolean}} opts
 */
export function mountChart(container, rows, opts) {
  const chart = createChart(container, {
    autoSize: true,
    ...themeOptions(),
    handleScroll: false,
    handleScale: false,
  });

  const area = chart.addSeries(AreaSeries, areaOptions());
  area.setData(rows.map((r) => ({ time: r.date, value: r.close })));

  let volume = null;
  const hasVolume = opts.showVolume && rows.some((r) => typeof r.volume === 'number');
  if (hasVolume) {
    volume = chart.addSeries(HistogramSeries, { ...volumeOptions(), priceFormat: { type: 'volume' }, priceScaleId: 'vol' });
    chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    volume.setData(rows.filter((r) => typeof r.volume === 'number').map((r) => ({ time: r.date, value: r.volume })));
    area.priceScale().applyOptions({ scaleMargins: { top: 0.08, bottom: 0.22 } });
  }
  chart.timeScale().fitContent();

  const byDate = new Map(rows.map((r) => [r.date, r]));
  chart.subscribeCrosshairMove((param) => {
    const t = typeof param.time === 'string' ? param.time : null;
    const row = t ? byDate.get(t) : null;
    if (!row) {
      opts.tip.classList.remove('is-visible');
      return;
    }
    opts.tipDate.textContent = formatDate(row.date);
    opts.tipClose.textContent = formatPrice(row.close);
    opts.tipVol.textContent = hasVolume ? 'Vol ' + formatVolume(row.volume) : '';
    opts.tip.classList.add('is-visible');
  });

  return {
    /** Re-apply theme colours (CSS vars alone do not reach the chart canvas). */
    applyTheme() {
      chart.applyOptions(themeOptions());
      area.applyOptions(areaOptions());
      if (volume) volume.applyOptions(volumeOptions());
    },
    destroy() {
      opts.tip.classList.remove('is-visible');
      chart.remove();
    },
  };
}
