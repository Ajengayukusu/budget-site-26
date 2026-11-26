// The dashboard: the month at a glance. Summary cards up top, where the
// money went, how this month compares with the last six, which budgets need
// watching, what bills are coming, and the latest activity.

import {
  monthTotals,
  categoryTotals,
  monthlySeries,
  budgetRows,
  transactionsInMonth,
  getState,
  dailyPace,
} from './store.js';
import { categoryById } from './data.js';
import { donutChart, incomeBars, progressBar } from './charts.js';
import { fmtMoney, fmtMoneyShort, monthShort, percent, daysUntil } from './money.js';
import { monthNav, bindMonthNav, transactionRow, emptyNote } from './views-common.js';

export function renderDashboard(root, ctx) {
  const month = ctx.month;
  const totals = monthTotals(month);
  const byCategory = categoryTotals(month);
  const series = monthlySeries(month, 6);
  const pace = dailyPace(month);
  const savingsRate = totals.income > 0 ? Math.max(0, Math.round((totals.left / totals.income) * 100)) : 0;

  const legend = byCategory
    .map((row) => {
      const cat = categoryById(row.id);
      return `
        <li>
          <span class="tx-dot" style="background:${cat.color}"></span>
          <span class="legend-name">${cat.name}</span>
          <span class="legend-pct">${percent(row.total, totals.spent)}%</span>
          <span class="legend-amt">${fmtMoney(row.total)}</span>
        </li>`;
    })
    .join('');

  const watch = budgetRows(month)
    .filter((r) => r.limit > 0)
    .sort((a, b) => b.ratio - a.ratio)
    .slice(0, 4)
    .map((r) => {
      const tone = r.ratio >= 1 ? 'over' : r.ratio >= 0.8 ? 'warn' : '';
      const note = r.ratio >= 1 ? `${fmtMoney(-r.left)} over budget` : `${fmtMoney(r.left)} left`;
      return `
        <li class="watch-row">
          <div class="watch-head"><span>${r.name}</span><span class="watch-note ${tone}">${note}</span></div>
          ${progressBar(r.ratio, tone)}
        </li>`;
    })
    .join('');

  const upcoming = upcomingBills(month);
  const recent = [...transactionsInMonth(month)].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6);
  const goals = getState().goals
    .map((g) => {
      const ratio = g.target > 0 ? g.saved / g.target : 0;
      return `
        <li class="goal-mini">
          <div class="watch-head"><span>${g.name}</span><span>${fmtMoney(g.saved)} of ${fmtMoney(g.target)}</span></div>
          ${progressBar(ratio)}
        </li>`;
    })
    .join('');

  root.innerHTML = `
    <section class="page-head">
      <div>
        <h1>Your household money, one calm page</h1>
        <p class="page-sub">Everything the household earned, spent and set aside — kept on this device, no account, no bank login.</p>
      </div>
      ${monthNav(month)}
    </section>

    <section class="cards" aria-label="Month summary">
      <article class="card stat">
        <span class="stat-label">Money in</span>
        <strong class="stat-value in">${fmtMoney(totals.income)}</strong>
        <span class="stat-note">${totals.count} entries this month</span>
      </article>
      <article class="card stat">
        <span class="stat-label">Money out</span>
        <strong class="stat-value out">${fmtMoney(totals.spent)}</strong>
        <span class="stat-note">about ${fmtMoney(pace.perDay)} a day so far</span>
      </article>
      <article class="card stat">
        <span class="stat-label">Left to spend</span>
        <strong class="stat-value">${fmtMoney(totals.left)}</strong>
        <span class="stat-note">projected month-end spend ${fmtMoney(pace.projected)}</span>
      </article>
      <article class="card stat">
        <span class="stat-label">Savings rate</span>
        <strong class="stat-value">${savingsRate}%</strong>
        <span class="stat-note">of income kept this month</span>
      </article>
    </section>

    <section class="grid-2">
      <article class="card">
        <h2>Where the money went</h2>
        <div class="donut-wrap">
          ${donutChart(byCategory)}
          <ul class="legend">${legend || '<li>No spending yet.</li>'}</ul>
        </div>
      </article>
      <article class="card">
        <h2>Income vs spending — last 6 months</h2>
        ${incomeBars(series, monthShort)}
        <p class="card-note">A month where green stands taller than red is a month the household got ahead.</p>
      </article>
    </section>

    <section class="grid-3">
      <article class="card">
        <h2>Budgets to watch</h2>
        <ul class="watch-list">${watch}</ul>
        <a class="text-link" href="#/budgets">See all budgets →</a>
      </article>
      <article class="card">
        <h2>Coming bills</h2>
        ${upcoming.length ? `<ul class="bill-mini">${upcoming}</ul>` : emptyNote('No bills due in the next two weeks.')}
        <a class="text-link" href="#/bills">See all bills →</a>
      </article>
      <article class="card">
        <h2>Savings goals</h2>
        <ul class="watch-list">${goals}</ul>
        <a class="text-link" href="#/goals">See all goals →</a>
      </article>
    </section>

    <section class="card">
      <div class="card-head">
        <h2>Latest activity</h2>
        <button class="btn btn-primary" data-add-tx>Add a transaction</button>
      </div>
      ${recent.length ? `<ul class="tx-list">${recent.map((t) => transactionRow(t)).join('')}</ul>` : emptyNote('Nothing recorded this month yet — add the first entry above.')}
      <a class="text-link" href="#/transactions">See every transaction →</a>
    </section>`;

  bindMonthNav(root, ctx);
  root.querySelector('[data-add-tx]').addEventListener('click', () => ctx.openAdd());
}

// Bills whose due day falls within the next 14 days, soonest first.
function upcomingBills(month) {
  const now = new Date();
  return getState()
    .bills.map((bill) => {
      const due = new Date(now.getFullYear(), now.getMonth(), bill.day);
      if (due < new Date(now.getFullYear(), now.getMonth(), now.getDate())) {
        due.setMonth(due.getMonth() + 1);
      }
      const iso = `${due.getFullYear()}-${String(due.getMonth() + 1).padStart(2, '0')}-${String(due.getDate()).padStart(2, '0')}`;
      return { ...bill, iso, inDays: daysUntil(iso) };
    })
    .filter((b) => b.inDays <= 14)
    .sort((a, b) => a.inDays - b.inDays)
    .slice(0, 4)
    .map((b) => {
      const when = b.inDays === 0 ? 'due today' : b.inDays === 1 ? 'due tomorrow' : `in ${b.inDays} days`;
      const paid = b.paidMonths && b.paidMonths[month];
      return `
        <li>
          <span class="tx-main">
            <span class="tx-note">${b.name}</span>
            <span class="tx-meta">${when}${paid ? ' · paid' : ''}</span>
          </span>
          <span class="tx-amount">${fmtMoneyShort(b.amount)}</span>
        </li>`;
    })
    .join('');
}
