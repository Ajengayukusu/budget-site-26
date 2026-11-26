// Planning pages: savings goals the household is working toward, and the
// recurring bills that arrive every month whether anyone remembers or not.

import { getState, addGoal, contributeToGoal, deleteGoal, toggleBillPaid, addBill, deleteBill } from './store.js';
import { EXPENSE_CATEGORIES, categoryById } from './data.js';
import { goalRing } from './charts.js';
import { fmtMoney, parseAmount, daysUntil, monthKeyOf, escapeHtml } from './money.js';
import { monthNav, bindMonthNav, emptyNote } from './views-common.js';

// --- Goals ------------------------------------------------------------------

export function renderGoals(root, ctx) {
  const goals = getState().goals;
  const totalSaved = goals.reduce((s, g) => s + g.saved, 0);
  const totalTarget = goals.reduce((s, g) => s + g.target, 0);

  const cards = goals
    .map((g) => {
      const ratio = g.target > 0 ? g.saved / g.target : 0;
      const left = Math.max(0, g.target - g.saved);
      const dueNote = g.due
        ? daysUntil(g.due) >= 0
          ? `${daysUntil(g.due)} days to the target date`
          : 'target date passed'
        : 'no target date';
      // A gentle plan: what setting aside each month from now would take.
      const monthsLeft = g.due ? Math.max(1, Math.ceil(daysUntil(g.due) / 30)) : 12;
      const perMonth = left > 0 ? left / monthsLeft : 0;
      return `
        <article class="card goal-card">
          <div class="goal-top">
            ${goalRing(ratio)}
            <div>
              <h2>${escapeHtml(g.name)}</h2>
              <p class="goal-figures"><strong>${fmtMoney(g.saved)}</strong> saved of ${fmtMoney(g.target)}</p>
              <p class="muted">${left > 0 ? `${fmtMoney(left)} to go · ${dueNote}` : 'Fully funded — well done.'}</p>
              ${left > 0 ? `<p class="muted">Setting aside about ${fmtMoney(perMonth)} a month gets there in time.</p>` : ''}
            </div>
          </div>
          <form class="goal-add" data-goal-add="${g.id}">
            <label class="field grow"><span>Add money</span>
              <input type="number" min="0" step="5" placeholder="50" inputmode="decimal" required /></label>
            <button class="btn btn-primary" type="submit">Add</button>
            <button class="btn btn-ghost" type="button" data-goal-del="${g.id}">Remove</button>
          </form>
        </article>`;
    })
    .join('');

  root.innerHTML = `
    <section class="page-head">
      <div>
        <h1>Savings goals</h1>
        <p class="page-sub">${fmtMoney(totalSaved)} set aside across ${goals.length} goals, of ${fmtMoney(totalTarget)} in total.</p>
      </div>
    </section>
    <section class="grid-2">${cards || emptyNote('No goals yet — the first one is the hardest to start and the easiest to keep.')}</section>
    <section class="card">
      <h2>Start a new goal</h2>
      <form id="goal-form" class="form-row">
        <label class="field grow"><span>What is it for?</span>
          <input type="text" id="g-name" placeholder="A slower December, a new boiler, a trip…" required maxlength="60" /></label>
        <label class="field"><span>Target $</span>
          <input type="number" id="g-target" min="1" step="10" placeholder="1000" inputmode="decimal" required /></label>
        <label class="field"><span>By when</span>
          <input type="date" id="g-due" /></label>
        <button class="btn btn-primary" type="submit">Create goal</button>
      </form>
    </section>`;

  root.querySelector('#goal-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const target = parseAmount(root.querySelector('#g-target').value);
    if (Number.isNaN(target)) return;
    addGoal({
      name: root.querySelector('#g-name').value,
      target,
      due: root.querySelector('#g-due').value,
    });
    ctx.refresh();
  });
  root.querySelectorAll('[data-goal-add]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const amount = parseAmount(form.querySelector('input').value);
      if (Number.isNaN(amount)) return;
      contributeToGoal(form.dataset.goalAdd, amount);
      ctx.refresh();
    });
  });
  root.querySelectorAll('[data-goal-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      deleteGoal(btn.dataset.goalDel);
      ctx.refresh();
    });
  });
}

// --- Bills ------------------------------------------------------------------

export function renderBills(root, ctx) {
  const month = ctx.month;
  const bills = [...getState().bills].sort((a, b) => a.day - b.day);
  const monthlyTotal = bills.reduce((s, b) => s + b.amount, 0);
  const paidTotal = bills.filter((b) => b.paidMonths && b.paidMonths[month]).reduce((s, b) => s + b.amount, 0);

  const rows = bills
    .map((b) => {
      const [year, mon] = month.split('-').map(Number);
      const dueIso = `${year}-${String(mon).padStart(2, '0')}-${String(Math.min(b.day, 28)).padStart(2, '0')}`;
      const isCurrent = month === monthKeyOf(new Date());
      const inDays = isCurrent ? daysUntil(dueIso) : null;
      const when = !isCurrent
        ? `due on day ${b.day}`
        : inDays < 0
          ? 'was due this month'
          : inDays === 0
            ? 'due today'
            : `due in ${inDays} days`;
      const paid = Boolean(b.paidMonths && b.paidMonths[month]);
      return `
        <li class="bill-row ${paid ? 'is-paid' : ''}">
          <span class="tx-dot" style="background:${categoryById(b.category).color}"></span>
          <span class="tx-main">
            <span class="tx-note">${escapeHtml(b.name)}</span>
            <span class="tx-meta">${categoryById(b.category).name} · ${when}</span>
          </span>
          <span class="tx-amount">${fmtMoney(b.amount)}</span>
          <button class="btn btn-small" data-bill-toggle="${b.id}">${paid ? 'Paid ✓' : 'Mark paid'}</button>
          <button class="btn btn-icon" data-bill-del="${b.id}" aria-label="Remove ${escapeHtml(b.name)}">×</button>
        </li>`;
    })
    .join('');

  const categoryOptions = EXPENSE_CATEGORIES.map((c) => `<option value="${c.id}">${c.name}</option>`).join('');

  root.innerHTML = `
    <section class="page-head">
      <div>
        <h1>Recurring bills</h1>
        <p class="page-sub">The fixed costs that arrive every month — ${fmtMoney(monthlyTotal)} in all, ${fmtMoney(paidTotal)} marked paid for the month shown.</p>
      </div>
      ${monthNav(month)}
    </section>
    <section class="card">
      ${rows ? `<ul class="tx-list">${rows}</ul>` : emptyNote('No recurring bills yet — rent, utilities and subscriptions belong here.')}
    </section>
    <section class="card">
      <h2>Add a recurring bill</h2>
      <form id="bill-form" class="form-row">
        <label class="field grow"><span>Bill name</span>
          <input type="text" id="b-name" placeholder="Electricity, rent, gym…" required maxlength="60" /></label>
        <label class="field"><span>Amount $</span>
          <input type="number" id="b-amount" min="0" step="1" placeholder="100" inputmode="decimal" required /></label>
        <label class="field"><span>Due day</span>
          <input type="number" id="b-day" min="1" max="28" step="1" placeholder="1" required /></label>
        <label class="field"><span>Category</span>
          <select id="b-category">${categoryOptions}</select></label>
        <button class="btn btn-primary" type="submit">Add bill</button>
      </form>
      <p class="card-note">Due days are capped at 28 so every month has the date. Marking a bill paid is a household checklist — it does not add a transaction; add the payment in Transactions when it leaves the account.</p>
    </section>`;

  bindMonthNav(root, ctx);
  root.querySelectorAll('[data-bill-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      toggleBillPaid(btn.dataset.billToggle, month);
      ctx.refresh();
    });
  });
  root.querySelectorAll('[data-bill-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      deleteBill(btn.dataset.billDel);
      ctx.refresh();
    });
  });
  root.querySelector('#bill-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const amount = parseAmount(root.querySelector('#b-amount').value);
    const day = Number(root.querySelector('#b-day').value);
    if (Number.isNaN(amount) || !(day >= 1 && day <= 28)) return;
    addBill({
      name: root.querySelector('#b-name').value,
      amount,
      day,
      category: root.querySelector('#b-category').value,
    });
    ctx.refresh();
  });
}

