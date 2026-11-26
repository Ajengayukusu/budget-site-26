// Money and calendar helpers for HomeLedger. Everything here is pure:
// no state, no DOM, just formatting and month arithmetic.

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const usdCompact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

// "$1,240.50" — full precision for figures a household acts on.
export function fmtMoney(value) {
  return usd.format(value || 0);
}

// "$1.2K" — for chart labels where space is tight.
export function fmtMoneyShort(value) {
  return Math.abs(value) >= 10000 ? usdCompact.format(value || 0) : usd.format(Math.round(value || 0));
}

// A month is handled everywhere as a "YYYY-MM" key.
export function monthKeyOf(date) {
  const d = typeof date === 'string' ? new Date(date + 'T12:00:00') : date;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function currentMonthKey() {
  return monthKeyOf(new Date());
}

// "2026-11" -> "November 2026"
export function monthLabel(key) {
  const [year, month] = key.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

// "2026-11" -> "Nov"
export function monthShort(key) {
  const [year, month] = key.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString('en-US', { month: 'short' });
}

export function shiftMonth(key, delta) {
  const [year, month] = key.split('-').map(Number);
  const d = new Date(year, month - 1 + delta, 1);
  return monthKeyOf(d);
}

// The last n month keys ending at `key`, oldest first.
export function recentMonths(key, n) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) out.push(shiftMonth(key, -i));
  return out;
}

// "2026-11-04" -> "Nov 4"
export function dayLabel(iso) {
  return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// "2026-11-04" -> "Tuesday, Nov 4"
export function fullDayLabel(iso) {
  return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Days from today until an ISO date (negative when past).
export function daysUntil(iso) {
  const now = new Date(todayISO() + 'T12:00:00');
  const then = new Date(iso + 'T12:00:00');
  return Math.round((then - now) / 86400000);
}

// Turn a form field into a positive number of dollars, or NaN.
export function parseAmount(raw) {
  const n = Number(String(raw).replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : NaN;
}

export function percent(part, whole) {
  if (!whole) return 0;
  return Math.round((part / whole) * 100);
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
