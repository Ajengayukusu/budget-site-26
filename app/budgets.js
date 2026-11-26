// Budgets: one monthly limit per category, shown against what has actually
// been spent. A limit can be changed right on its row — no settings page to
// hunt for — and a row turns amber, then red, as the month leans on it.

import { budgetRows, setBudget, monthTotals, dailyPace } from './store.js';
import { fmtMoney, percent, parseAmount } from './money.js';
import { progressBar } from './charts.js';
import { monthNav, bindMonthNav } from './views-common.js';

export function renderBudgets(root, ctx) {
  const month = ctx.month;
  const rows = budgetRows(month);
  const totals = monthTotals(month);
  const pace = dailyPace(month);
  const totalLimit = rows.reduce((s, r) => s + r.limit, 0);
  const totalUsed = rows.reduce((s, r) => s + r.used, 0);
  const over = rows.filter((r) => r.limit > 0 && r.used > r.limit);
  const dayShare = pace.daysInMonth > 0 ? pace.elapsed / pace.daysInMonth : 0;

  const rowHtml = rows
    .map((r) => {
      const tone = r.ratio >= 1 ? 'over' : r.ratio >= 0.8 ? 'warn' : '';
      const paceNote =
        r.limit === 0
          ? 'No limit set'
          : r.ratio >= 1
            ? `${fmtMoney(r.used - r.limit)} over the limit`
            : r.ratio > dayShare + 0.15
              ? 'Spending faster than the month is passing'
              : `${fmtMoney(r.left)} left for the rest of the month`;
      return `
        <li class="budget-row">
          <div class="budget-top">
            <span class="tx-dot" style="background:${r.color}"></span>
            <span class="budget-name">${r.name}</span>
            <span class="budget-figures">${fmtMoney(r.used)} <span class="muted">of</span> ${fmtMoney(r.limit)}</span>
            <span class="budget-pct ${tone}">${r.limit ? percent(r.used, r.limit) : 0}%</span>
          </div>
          ${progressBar(r.ratio, tone)}
          <div class="budget-bottom">
            <span class="muted">${paceNote}</span>
            <form class="limit-form" data-limit-for="${r.id}">
              <label>Limit $ <input type="number" min="0" step="10" value="${r.limit || ''}" placeholder="0" inputmode="decimal" /></label>
              <button class="btn btn-small" type="submit">Save</button>
            </form>
          </div>
        </li>`;
    })
    .join('');

  root.innerHTML = `
    <section class="page-head">
      <div>
        <h1>Monthly budgets</h1>
        <p class="page-sub">A limit is a promise the household makes to itself — set one per category and watch it here.</p>
      </div>
      ${monthNav(month)}
    </section>

    <section class="cards">
      <article class="card stat">
        <span class="stat-label">Total budget</span>
        <strong class="stat-value">${fmtMoney(totalLimit)}</strong>
        <span class="stat-note">across ${rows.filter((r) => r.limit > 0).length} categories</span>
      </article>
      <article class="card stat">
        <span class="stat-label">Spent against it</span>
        <strong class="stat-value out">${fmtMoney(totalUsed)}</strong>
        <span class="stat-note">${percent(totalUsed, totalLimit)}% of the plan</span>
      </article>
      <article class="card stat">
        <span class="stat-label">Income this month</span>
        <strong class="stat-value in">${fmtMoney(totals.income)}</strong>
        <span class="stat-note">${fmtMoney(totals.income - totalLimit)} of it is not budgeted to a category</span>
      </article>
      <article class="card stat">
        <span class="stat-label">Over budget</span>
        <strong class="stat-value ${over.length ? 'out' : ''}">${over.length ? over.map((r) => r.name).join(', ') : 'None'}</strong>
        <span class="stat-note">${over.length ? 'Worth a look before next month' : 'Every category is inside its limit'}</span>
      </article>
    </section>

    <section class="card">
      <ul class="budget-list">${rowHtml}</ul>
    </section>`;

  bindMonthNav(root, ctx);
  root.querySelectorAll('.limit-form').forEach((form) => {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const amount = parseAmount(form.querySelector('input').value || '0');
      setBudget(form.dataset.limitFor, Number.isNaN(amount) ? 0 : amount);
      ctx.refresh();
    });
  });
}
