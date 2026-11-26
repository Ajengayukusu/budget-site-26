# budget-site-26

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/Ajengayukusu/budget-site-26/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/Ajengayukusu/budget-site-26/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

**HomeLedger** — a calm, private household budget planner that runs entirely in the browser. No account, no bank connection, no network: every figure stays in the browser's local storage on your own device.

What a household can do with it:

- **Dashboard** — the month at a glance: money in, money out, what's left, savings rate, a donut of spending by category, income vs spending over the last 6 months, budgets that need watching, bills coming due, and the latest activity.
- **Transactions** — every entry for the month, grouped by day, with search and category/type filters; add entries from the dialog on any page, delete them here.
- **Budgets** — a monthly limit per category (housing, groceries, transport, dining and more), shown against actual spending with pace warnings, editable right on the row.
- **Goals** — savings goals with progress rings, a "per month to get there" plan for each, and one-tap contributions.
- **Bills** — the recurring bills that arrive every month, with due-day countdowns and a paid checklist per month.
- **Insights** — six-month trends, day-by-day spending shape, what changed against last month, and plain-language observations computed from the household's own figures.

The site opens with a realistic starter household (six months of history, generated relative to today) so every page is alive on first load; from there it is the household's own ledger. All figures can be exported to CSV from the footer.

The site itself is plain static files under `app/` — HTML, CSS and ES modules split by job (`store.js`, `charts.js`, `dashboard.js`, `ledger.js`, `budgets.js`, `plan.js`, `reports.js`) — with no build step and no dependencies. `main.ts` is the hand-in program: it copies `app/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 (use `--port` for another port). To hand the entry in the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=50v8qgc6&utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
