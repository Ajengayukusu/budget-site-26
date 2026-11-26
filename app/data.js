// HomeLedger's vocabulary: the categories a household actually spends in,
// and the starter household the site opens with.
//
// The starter data is generated relative to *today*, so whenever someone
// first opens the site the current month is already lived-in — salary in,
// rent out, groceries through the month — and the five months before it give
// the charts a real history. Amounts vary month to month through a small
// seeded random, so the figures look like a household, not a spreadsheet.

export const EXPENSE_CATEGORIES = [
  { id: 'housing', name: 'Housing & Rent', color: '#2f6f4e' },
  { id: 'groceries', name: 'Groceries', color: '#7fb069' },
  { id: 'utilities', name: 'Utilities & Bills', color: '#e0a458' },
  { id: 'transport', name: 'Transport', color: '#4d96ff' },
  { id: 'dining', name: 'Dining Out', color: '#ef6461' },
  { id: 'health', name: 'Health & Pharmacy', color: '#9b5de5' },
  { id: 'kids', name: 'Kids & School', color: '#f15bb5' },
  { id: 'fun', name: 'Fun & Streaming', color: '#00bbf9' },
  { id: 'shopping', name: 'Shopping & Home', color: '#8d6e63' },
  { id: 'other', name: 'Everything Else', color: '#90a4ae' },
];

export const INCOME_CATEGORIES = [
  { id: 'salary', name: 'Salary', color: '#2f6f4e' },
  { id: 'freelance', name: 'Freelance & Side Work', color: '#588157' },
  { id: 'other-in', name: 'Other Income', color: '#a3b18a' },
];

export function categoryById(id) {
  return (
    EXPENSE_CATEGORIES.find((c) => c.id === id) ||
    INCOME_CATEGORIES.find((c) => c.id === id) ||
    EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1]
  );
}

// A tiny deterministic random so a given month always seeds the same figures.
function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function iso(year, monthIndex, day) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

let nextId = 1;
function tx(date, type, category, note, amount) {
  return { id: `seed-${nextId++}`, date, type, category, note, amount };
}

// Build the starter household: six months of transactions ending this month,
// monthly budget limits, three savings goals and the recurring bills.
export function seedState(now = new Date()) {
  nextId = 1;
  const transactions = [];
  const year = now.getFullYear();
  const month = now.getMonth();
  const today = now.getDate();

  for (let back = 5; back >= 0; back--) {
    const d = new Date(year, month - back, 1);
    const y = d.getFullYear();
    const m = d.getMonth();
    const rand = seededRandom(y * 100 + m);
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const lastDay = back === 0 ? today : daysInMonth;
    const drift = 1 + (rand() - 0.5) * 0.14; // this month runs a little hot or cool

    const add = (day, type, category, note, amount) => {
      if (day <= lastDay) transactions.push(tx(iso(y, m, day), type, category, note, Math.round(amount * 100) / 100));
    };

    add(1, 'income', 'salary', 'Salary — Maya', 3420);
    add(15, 'income', 'salary', 'Salary — Daniel', 2185);
    if (rand() > 0.45) add(9 + Math.floor(rand() * 8), 'income', 'freelance', 'Freelance design invoice', 240 + rand() * 260);

    add(2, 'expense', 'housing', 'Rent — Maple Court apartment', 1650);
    add(3, 'expense', 'utilities', 'Electricity bill', (86 + rand() * 30) * drift);
    add(6, 'expense', 'utilities', 'Water & trash', 54 + rand() * 10);
    add(11, 'expense', 'utilities', 'Internet — fiber 300', 59.99);
    add(4, 'expense', 'transport', 'Car insurance', 142);
    add(18, 'expense', 'transport', 'Fuel', (64 + rand() * 30) * drift);
    add(23, 'expense', 'transport', 'Metro cards top-up', 40);

    const groceryTrips = [
      [3, 'Weekly groceries — GreenMart'],
      [8, 'Groceries — farmers market'],
      [13, 'Weekly groceries — GreenMart'],
      [19, 'Groceries — Asian market run'],
      [24, 'Weekly groceries — GreenMart'],
      [27, 'Top-up: milk, eggs, fruit'],
    ];
    for (const [day, note] of groceryTrips) add(day, 'expense', 'groceries', note, (68 + rand() * 62) * drift);

    add(7, 'expense', 'dining', 'Pizza night with the kids', 38 + rand() * 14);
    add(16, 'expense', 'dining', 'Lunch — noodle bar', 24 + rand() * 10);
    if (rand() > 0.35) add(25, 'expense', 'dining', 'Date night — trattoria', 72 + rand() * 30);

    add(5, 'expense', 'fun', 'Streaming bundle', 27.99);
    add(20, 'expense', 'fun', rand() > 0.5 ? 'Cinema — family matinee' : 'Board game for family night', 32 + rand() * 22);
    add(10, 'expense', 'health', 'Pharmacy — vitamins & refills', 28 + rand() * 26);
    if (back % 2 === 0) add(21, 'expense', 'health', 'Dentist check-up', 85);
    add(12, 'expense', 'kids', 'School supplies & activity fees', (46 + rand() * 30) * drift);
    add(26, 'expense', 'kids', 'Swimming lessons', 60);
    if (rand() > 0.4) add(14 + Math.floor(rand() * 9), 'expense', 'shopping', rand() > 0.5 ? 'Home store — storage boxes' : 'Clothing — kids shoes', 42 + rand() * 58);
    if (rand() > 0.55) add(17, 'expense', 'other', 'Gift for a birthday', 30 + rand() * 25);
  }

  transactions.sort((a, b) => (a.date < b.date ? -1 : 1));

  return {
    version: 1,
    transactions,
    budgets: {
      housing: 1700,
      groceries: 620,
      utilities: 320,
      transport: 300,
      dining: 180,
      health: 160,
      kids: 220,
      fun: 120,
      shopping: 200,
      other: 100,
    },
    goals: [
      { id: 'goal-trip', name: 'Family trip to the coast', target: 2400, saved: 1350, due: '2027-06-30' },
      { id: 'goal-buffer', name: 'Emergency buffer', target: 6000, saved: 3850, due: '2027-12-31' },
      { id: 'goal-laptop', name: 'New laptop for Daniel', target: 1100, saved: 420, due: '2027-03-31' },
    ],
    bills: [
      { id: 'bill-rent', name: 'Rent — Maple Court', amount: 1650, day: 2, category: 'housing', paidMonths: {} },
      { id: 'bill-electric', name: 'Electricity', amount: 104, day: 5, category: 'utilities', paidMonths: {} },
      { id: 'bill-internet', name: 'Internet — fiber 300', amount: 59.99, day: 11, category: 'utilities', paidMonths: {} },
      { id: 'bill-insurance', name: 'Car insurance', amount: 142, day: 4, category: 'transport', paidMonths: {} },
      { id: 'bill-streaming', name: 'Streaming bundle', amount: 27.99, day: 5, category: 'fun', paidMonths: {} },
      { id: 'bill-swim', name: 'Swimming lessons', amount: 60, day: 26, category: 'kids', paidMonths: {} },
    ],
  };
}
