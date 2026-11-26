// Insights: what the numbers say when you step back — six months of
// income against spending, the shape of this month day by day, how each
// category moved against last month, and a few plain-language observations
// the household can act on.

import {
  monthTotals,
  monthlySeries,
  categoryTotals,
  transactionsInMonth,
  dailyPace,
} from './store.js';
import { categoryById } from './data.js';
import { incomeBars, dailyArea } from './charts.js';
import { fmtMoney, monthShort, shiftMonth, percent } from './money.js';
import { monthNav, bindMonthNav, emptyNote } from './views-common.js';

export function renderReports(root, ctx) {
  const month = ctx.month;
  const totals = monthTotals(month);
  const series = monthlySeries(month, 6);
  const pace = dailyPace(month);
  const list = transactionsInMonth(month);

  // Cumulative spend by day for the area chart.
  const byDay = new Map();
  for (const t of list) {
    if (t.type !== 'expense') continue;
    const day = Number(t.date.slice(8, 10));
    byDay.set(day, (byDay.get(day) || 0) + t.amount);
  }
  let running = 0;
  const points = [...byDay.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([day, sum]) => ({ day, total: (running += sum) }));

  const biggest = list
    .filter((t) => t.type === 'expense')
    .sort((a, b) => b.amount - a.amount)[0];
  const topCategory = categoryTotals(month)[0];
  const bestMonth = [...series].sort((a, b) => b.left - a.left)[0];

  // Category movement against last month.
  const prev = new Map(categoryTotals(shiftMonth(month, -1)).map((r) => [r.id, r.total]));
  const moves = categoryTotals(month)
    .map((r) => {
      const before = prev.get(r.id) || 0;
      return { ...r, before, delta: r.total - before };
    })
    .filter((r) => Math.abs(r.delta) >= 10)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 5);

  const tips = buildTips({ totals, pace, topCategory, moves, series });

  root.innerHTML = `
    <section class="page-head">
      <div>
        <h1>Insights</h1>
        <p class="page-sub">Patterns worth knowing, computed from the household's own entries — nothing leaves this device.</p>
      </div>
      ${monthNav(month)}
    </section>

    <section class="grid-2">
      <article class="card">
        <h2>Income vs spending — last 6 months</h2>
        ${incomeBars(series, monthShort)}
        <p class="card-note">Best month in this run: ${bestMonth ? `${monthShort(bestMonth.key)}, keeping ${fmtMoney(bestMonth.left)}` : '—'}.</p>
      </article>
      <article class="card">
        <h2>How this month filled up</h2>
        ${dailyArea(points, pace.daysInMonth)}
        <p class="card-note">Spending day by day. A steep early slope usually means rent and bills landing in the first week.</p>
      </article>
    </section>

    <section class="cards">
      <article class="card stat">
        <span class="stat-label">Average day</span>
        <strong class="stat-value">${fmtMoney(pace.perDay)}</strong>
        <span class="stat-note">spent per day so far</span>
      </article>
      <article class="card stat">
        <span class="stat-label">Biggest single expense</span>
        <strong class="stat-value">${biggest ? fmtMoney(biggest.amount) : '—'}</strong>
        <span class="stat-note">${biggest ? biggest.note : 'nothing recorded'}</span>
      </article>
      <article class="card stat">
        <span class="stat-label">Top category</span>
        <strong class="stat-value">${topCategory ? categoryById(topCategory.id).name.split(' ')[0] : '—'}</strong>
        <span class="stat-note">${topCategory ? `${fmtMoney(topCategory.total)} — ${percent(topCategory.total, totals.spent)}% of all spending` : ''}</span>
      </article>
      <article class="card stat">
        <span class="stat-label">Projected month-end</span>
        <strong class="stat-value">${fmtMoney(pace.projected)}</strong>
        <span class="stat-note">if the current pace holds</span>
      </article>
    </section>

    <section class="grid-2">
      <article class="card">
        <h2>What changed since last month</h2>
        ${moves.length ? `<ul class="move-list">${moves.map(moveRow).join('')}</ul>` : emptyNote('No category moved by more than $10 against last month.')}
      </article>
      <article class="card">
        <h2>Worth knowing</h2>
        <ul class="tip-list">${tips.map((t) => `<li>${t}</li>`).join('')}</ul>
      </article>
    </section>`;

  bindMonthNav(root, ctx);
}

function moveRow(r) {
  const cat = categoryById(r.id);
  const up = r.delta > 0;
  return `
    <li>
      <span class="tx-dot" style="background:${cat.color}"></span>
      <span class="tx-main">
        <span class="tx-note">${cat.name}</span>
        <span class="tx-meta">was ${fmtMoney(r.before)} last month</span>
      </span>
      <span class="tx-amount ${up ? 'amt-out' : 'amt-in'}">${up ? '▲' : '▼'} ${fmtMoney(Math.abs(r.delta))}</span>
    </li>`;
}

// Plain sentences drawn from the figures themselves — never generic advice.
function buildTips({ totals, pace, topCategory, moves, series }) {
  const tips = [];
  if (totals.income > 0) {
    const rate = Math.round((totals.left / totals.income) * 100);
    tips.push(
      rate >= 20
        ? `The household kept ${rate}% of its income this month — at or above the 20% many planners aim for.`
        : rate >= 0
          ? `The household kept ${rate}% of its income this month. Moving one recurring bill's worth into a goal would lift that noticeably.`
          : `Spending passed income this month by ${fmtMoney(-totals.left)}. The budgets page shows which category ran over first.`,
    );
  }
  if (topCategory) {
    tips.push(
      `${categoryById(topCategory.id).name} is the largest slice at ${fmtMoney(topCategory.total)}. A 10% trim there is worth ${fmtMoney(topCategory.total * 0.1)} — more than most small categories cost in total.`,
    );
  }
  const riser = moves.find((m) => m.delta > 25);
  if (riser) {
    tips.push(
      `${categoryById(riser.id).name} rose ${fmtMoney(riser.delta)} against last month — the biggest single jump. One look at its entries usually explains it.`,
    );
  }
  const savedMonths = series.filter((m) => m.left > 0).length;
  tips.push(`In ${savedMonths} of the last ${series.length} months the household spent less than it earned.`);
  if (pace.projected > totals.income && totals.income > 0) {
    tips.push(
      `At the current daily pace, spending reaches ${fmtMoney(pace.projected)} by month-end — above this month's income of ${fmtMoney(totals.income)}.`,
    );
  }
  return tips;
}
