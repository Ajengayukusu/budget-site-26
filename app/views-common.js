// Small pieces every page shares: the month switcher, a transaction row,
// and the empty-state note used when a list has nothing in it yet.

import { categoryById } from './data.js';
import { fmtMoney, monthLabel, shiftMonth, dayLabel, escapeHtml } from './money.js';

// ‹ November 2026 › — the switcher that walks the household through its months.
export function monthNav(month) {
  return `
    <div class="month-nav" role="group" aria-label="Choose month">
      <button class="btn btn-ghost" data-month-shift="-1" aria-label="Previous month">‹</button>
      <span class="month-name">${monthLabel(month)}</span>
      <button class="btn btn-ghost" data-month-shift="1" aria-label="Next month">›</button>
    </div>`;
}

export function bindMonthNav(root, ctx) {
  root.querySelectorAll('[data-month-shift]').forEach((btn) => {
    btn.addEventListener('click', () => ctx.setMonth(shiftMonth(ctx.month, Number(btn.dataset.monthShift))));
  });
}

// One transaction as a list row: category dot, note, date, signed amount,
// and a quiet delete button.
export function transactionRow(t, { deletable = false } = {}) {
  const cat = categoryById(t.category);
  const sign = t.type === 'income' ? '+' : '−';
  const cls = t.type === 'income' ? 'amt-in' : 'amt-out';
  return `
    <li class="tx-row">
      <span class="tx-dot" style="background:${cat.color}" aria-hidden="true"></span>
      <span class="tx-main">
        <span class="tx-note">${escapeHtml(t.note)}</span>
        <span class="tx-meta">${cat.name} · ${dayLabel(t.date)}</span>
      </span>
      <span class="tx-amount ${cls}">${sign}${fmtMoney(t.amount)}</span>
      ${deletable ? `<button class="btn btn-icon" data-delete-tx="${t.id}" aria-label="Delete ${escapeHtml(t.note)}">×</button>` : ''}
    </li>`;
}

export function emptyNote(text) {
  return `<p class="empty-note">${text}</p>`;
}
