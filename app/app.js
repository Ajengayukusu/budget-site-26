// HomeLedger's shell: hash routing between the six pages, the shared
// "viewing month" the month switchers move, the add-transaction dialog,
// and the footer tools (CSV export, reset). Pages themselves live in
// dashboard.js, ledger.js, budgets.js, plan.js and reports.js.

import { renderDashboard } from './dashboard.js';
import { renderLedger } from './ledger.js';
import { renderBudgets } from './budgets.js';
import { renderGoals, renderBills } from './plan.js';
import { renderReports } from './reports.js';
import { addTransaction, getState, resetToStarter } from './store.js';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from './data.js';
import { currentMonthKey, monthKeyOf, todayISO, parseAmount } from './money.js';

const view = document.querySelector('#view');
let month = currentMonthKey();

const routes = {
  '/': renderDashboard,
  '/transactions': renderLedger,
  '/budgets': renderBudgets,
  '/goals': renderGoals,
  '/bills': renderBills,
  '/insights': renderReports,
};

function routePath() {
  const hash = location.hash.replace(/^#/, '');
  return routes[hash] ? hash : '/';
}

const ctx = {
  get month() {
    return month;
  },
  setMonth(next) {
    month = next;
    render();
  },
  refresh() {
    render();
  },
  openAdd() {
    openAddDialog();
  },
};

function render() {
  const path = routePath();
  document.querySelectorAll('[data-nav]').forEach((a) => {
    a.classList.toggle('active', a.dataset.nav === path);
  });
  routes[path](view, ctx);
  view.focus?.();
}

window.addEventListener('hashchange', render);

// --- Add-transaction dialog ---------------------------------------------------

const dialog = document.querySelector('#add-dialog');
const addForm = document.querySelector('#add-form');
const categorySelect = document.querySelector('#a-category');

function fillCategories(type) {
  const list = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  categorySelect.innerHTML = list.map((c) => `<option value="${c.id}">${c.name}</option>`).join('');
}

function openAddDialog() {
  addForm.reset();
  document.querySelector('input[name="a-type"][value="expense"]').checked = true;
  fillCategories('expense');
  document.querySelector('#a-date').value = todayISO();
  dialog.showModal();
  document.querySelector('#a-note').focus();
}

document.querySelectorAll('input[name="a-type"]').forEach((radio) => {
  radio.addEventListener('change', () => fillCategories(radio.value));
});
document.querySelector('#add-cancel').addEventListener('click', () => dialog.close());
document.querySelector('#head-add').addEventListener('click', openAddDialog);

addForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const amount = parseAmount(document.querySelector('#a-amount').value);
  const note = document.querySelector('#a-note').value.trim();
  const date = document.querySelector('#a-date').value;
  if (Number.isNaN(amount) || !note || !date) return;
  const type = document.querySelector('input[name="a-type"]:checked').value;
  addTransaction({ date, type, category: categorySelect.value, note, amount });
  dialog.close();
  // Land the household on the month it just wrote to, so the entry is visible.
  month = monthKeyOf(date);
  render();
});

// --- Footer tools ---------------------------------------------------------------

document.querySelector('#export-csv').addEventListener('click', () => {
  const rows = [['date', 'type', 'category', 'note', 'amount']];
  for (const t of getState().transactions) {
    rows.push([t.date, t.type, t.category, `"${String(t.note).replaceAll('"', '""')}"`, t.amount.toFixed(2)]);
  }
  const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'homeledger-transactions.csv';
  link.click();
  URL.revokeObjectURL(link.href);
});

document.querySelector('#reset-demo').addEventListener('click', () => {
  resetToStarter();
  month = currentMonthKey();
  render();
});

render();
