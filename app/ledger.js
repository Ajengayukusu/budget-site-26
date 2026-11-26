// The ledger: every transaction in a month, searchable and filterable,
// with the month's totals always in view. Deleting here is the one place
// entries are removed, and the dashboard feels it immediately.

import { transactionsInMonth, monthTotals, deleteTransaction } from './store.js';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, categoryById } from './data.js';
import { fmtMoney, fullDayLabel } from './money.js';
import { monthNav, bindMonthNav, transactionRow, emptyNote } from './views-common.js';

export function renderLedger(root, ctx) {
  const month = ctx.month;
  const totals = monthTotals(month);
  const all = [...transactionsInMonth(month)].sort((a, b) => (a.date < b.date ? 1 : -1));

  const categoryOptions = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES]
    .map((c) => `<option value="${c.id}">${c.name}</option>`)
    .join('');

  root.innerHTML = `
    <section class="page-head">
      <div>
        <h1>Transactions</h1>
        <p class="page-sub">In ${fmtMoney(totals.income)} · Out ${fmtMoney(totals.spent)} · Left ${fmtMoney(totals.left)}</p>
      </div>
      ${monthNav(month)}
    </section>

    <section class="card">
      <div class="filters">
        <label class="field grow">
          <span>Search</span>
          <input type="search" id="f-search" placeholder="Try “groceries” or “rent”" autocomplete="off" />
        </label>
        <label class="field">
          <span>Category</span>
          <select id="f-category"><option value="">All categories</option>${categoryOptions}</select>
        </label>
        <label class="field">
          <span>Type</span>
          <select id="f-type">
            <option value="">In &amp; out</option>
            <option value="income">Money in</option>
            <option value="expense">Money out</option>
          </select>
        </label>
        <button class="btn btn-primary" data-add-tx>Add a transaction</button>
      </div>
      <div id="tx-results"></div>
    </section>`;

  bindMonthNav(root, ctx);
  root.querySelector('[data-add-tx]').addEventListener('click', () => ctx.openAdd());

  const results = root.querySelector('#tx-results');
  const search = root.querySelector('#f-search');
  const category = root.querySelector('#f-category');
  const type = root.querySelector('#f-type');

  function draw() {
    const q = search.value.trim().toLowerCase();
    const filtered = all.filter((t) => {
      if (category.value && t.category !== category.value) return false;
      if (type.value && t.type !== type.value) return false;
      if (q && !`${t.note} ${categoryById(t.category).name}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (!filtered.length) {
      results.innerHTML = emptyNote(
        all.length ? 'No transaction matches those filters.' : 'Nothing recorded this month yet — add the first entry with the button above.',
      );
      return;
    }
    // Group the rows under their day, newest day first.
    let html = '';
    let lastDate = '';
    for (const t of filtered) {
      if (t.date !== lastDate) {
        if (lastDate) html += '</ul>';
        html += `<h3 class="day-head">${fullDayLabel(t.date)}</h3><ul class="tx-list">`;
        lastDate = t.date;
      }
      html += transactionRow(t, { deletable: true });
    }
    html += '</ul>';
    const inSum = filtered.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const outSum = filtered.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    html += `<p class="list-foot">Showing ${filtered.length} of ${all.length} — in ${fmtMoney(inSum)}, out ${fmtMoney(outSum)}</p>`;
    results.innerHTML = html;
    results.querySelectorAll('[data-delete-tx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        deleteTransaction(btn.dataset.deleteTx);
        ctx.refresh();
      });
    });
  }

  search.addEventListener('input', draw);
  category.addEventListener('change', draw);
  type.addEventListener('change', draw);
  draw();
}
