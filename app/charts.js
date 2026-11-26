// Charts drawn as inline SVG strings — no library, no canvas, no network.
// Each builder takes plain numbers and returns markup the views drop in.

import { categoryById } from './data.js';
import { fmtMoney, fmtMoneyShort, clamp } from './money.js';

function polar(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

function arcPath(cx, cy, rOuter, rInner, startAngle, endAngle) {
  const [sx, sy] = polar(cx, cy, rOuter, startAngle);
  const [ex, ey] = polar(cx, cy, rOuter, endAngle);
  const [sx2, sy2] = polar(cx, cy, rInner, endAngle);
  const [ex2, ey2] = polar(cx, cy, rInner, startAngle);
  const large = endAngle - startAngle > 180 ? 1 : 0;
  return [
    `M ${sx.toFixed(2)} ${sy.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${large} 1 ${ex.toFixed(2)} ${ey.toFixed(2)}`,
    `L ${sx2.toFixed(2)} ${sy2.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${large} 0 ${ex2.toFixed(2)} ${ey2.toFixed(2)}`,
    'Z',
  ].join(' ');
}

// Donut of spending by category. rows: [{id, total}] biggest first.
// The centre names the month's total spend.
export function donutChart(rows, size = 240) {
  const total = rows.reduce((sum, r) => sum + r.total, 0);
  if (total <= 0) {
    return `<div class="chart-empty">No spending recorded this month yet.</div>`;
  }
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = size / 2 - 6;
  const rInner = rOuter * 0.62;
  let angle = 0;
  const slices = rows
    .map((row) => {
      const sweep = (row.total / total) * 360;
      const start = angle;
      angle += sweep;
      // A hair under 360 keeps a full circle from collapsing into no arc.
      const path = arcPath(cx, cy, rOuter, rInner, start, Math.min(angle - 0.4, start + 359.6));
      const cat = categoryById(row.id);
      return `<path d="${path}" fill="${cat.color}"><title>${cat.name}: ${fmtMoney(row.total)}</title></path>`;
    })
    .join('');
  return `
    <svg class="chart donut" viewBox="0 0 ${size} ${size}" role="img" aria-label="Spending by category, ${fmtMoney(total)} in total">
      ${slices}
      <text x="${cx}" y="${cy - 6}" class="donut-total">${fmtMoney(total)}</text>
      <text x="${cx}" y="${cy + 16}" class="donut-label">spent</text>
    </svg>`;
}

// Grouped bars: income vs spending for a run of months.
// series: [{key, income, spent}] with labels from labelOf(key).
export function incomeBars(series, labelOf, width = 560, height = 240) {
  const max = Math.max(...series.map((m) => Math.max(m.income, m.spent)), 1);
  const padBottom = 26;
  const padTop = 14;
  const plotH = height - padBottom - padTop;
  const groupW = width / series.length;
  const barW = Math.min(30, groupW / 3.4);
  const bars = series
    .map((m, i) => {
      const gx = i * groupW + groupW / 2;
      const inH = (m.income / max) * plotH;
      const outH = (m.spent / max) * plotH;
      const base = height - padBottom;
      return `
        <rect x="${(gx - barW - 3).toFixed(1)}" y="${(base - inH).toFixed(1)}" width="${barW}" height="${inH.toFixed(1)}" rx="4" class="bar-in"><title>Income: ${fmtMoney(m.income)}</title></rect>
        <rect x="${(gx + 3).toFixed(1)}" y="${(base - outH).toFixed(1)}" width="${barW}" height="${outH.toFixed(1)}" rx="4" class="bar-out"><title>Spent: ${fmtMoney(m.spent)}</title></rect>
        <text x="${gx}" y="${height - 8}" class="axis-label">${labelOf(m.key)}</text>`;
    })
    .join('');
  return `
    <svg class="chart bars" viewBox="0 0 ${width} ${height}" role="img" aria-label="Income versus spending by month">
      <line x1="0" y1="${height - padBottom}" x2="${width}" y2="${height - padBottom}" class="axis-line" />
      ${bars}
    </svg>
    <div class="chart-legend">
      <span><i class="swatch swatch-in"></i>Money in</span>
      <span><i class="swatch swatch-out"></i>Money out</span>
    </div>`;
}

// Cumulative spending through the days of one month, as a soft area chart.
// points: [{day, total}] already cumulative; daysInMonth sets the x scale.
export function dailyArea(points, daysInMonth, width = 560, height = 200) {
  if (points.length === 0) return `<div class="chart-empty">Nothing spent yet this month.</div>`;
  const max = Math.max(...points.map((p) => p.total), 1);
  const pad = { top: 12, right: 8, bottom: 22, left: 8 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const x = (day) => pad.left + ((day - 1) / Math.max(daysInMonth - 1, 1)) * plotW;
  const y = (v) => pad.top + plotH - (v / max) * plotH;
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(p.day).toFixed(1)} ${y(p.total).toFixed(1)}`).join(' ');
  const last = points[points.length - 1];
  const area = `${line} L ${x(last.day).toFixed(1)} ${y(0).toFixed(1)} L ${x(points[0].day).toFixed(1)} ${y(0).toFixed(1)} Z`;
  return `
    <svg class="chart area" viewBox="0 0 ${width} ${height}" role="img" aria-label="Spending day by day, ${fmtMoney(last.total)} by day ${last.day}">
      <path d="${area}" class="area-fill" />
      <path d="${line}" class="area-line" />
      <circle cx="${x(last.day).toFixed(1)}" cy="${y(last.total).toFixed(1)}" r="4" class="area-dot" />
      <text x="${pad.left + 16}" y="${height - 6}" class="axis-label">Day 1</text>
      <text x="${width - pad.right}" y="${height - 6}" class="axis-label end">Day ${daysInMonth}</text>
      <text x="${pad.left + 2}" y="${pad.top + 4}" class="axis-value">${fmtMoneyShort(max)}</text>
    </svg>`;
}

// A slim progress bar used for budgets and goals alike.
export function progressBar(ratio, tone = '') {
  const pct = clamp(Math.round(ratio * 100), 0, 100);
  return `<div class="progress ${tone}"><span style="width:${pct}%"></span></div>`;
}

// A ring for a savings goal: how much of the circle is filled.
export function goalRing(ratio, size = 92) {
  const r = (size - 10) / 2;
  const c = 2 * Math.PI * r;
  const filled = clamp(ratio, 0, 1) * c;
  return `
    <svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${Math.round(ratio * 100)} percent saved">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-track" />
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-fill"
        stroke-dasharray="${filled.toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})" />
      <text x="${size / 2}" y="${size / 2 + 5}" class="ring-text">${Math.round(ratio * 100)}%</text>
    </svg>`;
}
