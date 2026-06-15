/* ============================================================
   app.js — Monthly Savings Tracker (with localStorage)

   DATA FLOW:
   ──────────
   1. On page load  → loadFromStorage() reads saved data from browser
   2. On any change → saveToStorage()  writes updated data to browser
   3. localStorage keeps data even after closing the tab/browser
   4. Data is stored as JSON strings under named keys

   STORAGE KEYS USED:
   ──────────────────
   "tracker_transactions" → array of transaction objects
   "tracker_budgets"      → object of category budget limits
   "tracker_nextId"       → the next available transaction ID
   ============================================================ */


/* ============================================================
   CONSTANTS
   ============================================================ */
const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];
const SHORT = [
  'Jan','Feb','Mar','Apr','May','Jun',
  'Jul','Aug','Sep','Oct','Nov','Dec'
];
const CATS = {
  income:  ['Salary', 'Freelance', 'Investment', 'Gift', 'Other income'],
  expense: ['Food', 'Transport', 'Housing', 'Entertainment', 'Health', 'Shopping', 'Utilities', 'Other']
};
const CHART_COLORS = [
  '#1D9E75', '#D85A30', '#378ADD', '#BA7517',
  '#D4537E', '#639922', '#534AB7', '#888780'
];

// Default sample transactions shown on first run
// Once the user adds/deletes data, localStorage takes over
const DEFAULT_TRANSACTIONS = [
  { id:1,  type:'income',  desc:'Monthly salary',   amount:150000, cat:'Salary',       date:'2026-04-01' },
  { id:2,  type:'expense', desc:'Grocery shopping', amount:7200,   cat:'Food',          date:'2026-04-05' },
  { id:3,  type:'expense', desc:'Bus pass',          amount:2800,   cat:'Transport',     date:'2026-04-10' },
  { id:4,  type:'income',  desc:'Freelance project', amount:22000,  cat:'Freelance',     date:'2026-04-15' },
  { id:5,  type:'expense', desc:'Electricity bill',  amount:5800,   cat:'Utilities',     date:'2026-04-18' },
  { id:6,  type:'income',  desc:'Monthly salary',   amount:150000, cat:'Salary',       date:'2026-05-01' },
  { id:7,  type:'expense', desc:'Grocery shopping', amount:9100,   cat:'Food',          date:'2026-05-04' },
  { id:8,  type:'expense', desc:'Bus pass',          amount:3000,   cat:'Transport',     date:'2026-05-09' },
  { id:9,  type:'expense', desc:'Gym membership',   amount:4500,   cat:'Health',        date:'2026-05-12' },
  { id:10, type:'expense', desc:'Movie & dinner',   amount:6200,   cat:'Entertainment', date:'2026-05-20' },
  { id:11, type:'income',  desc:'Monthly salary',   amount:150000, cat:'Salary',       date:'2026-06-01' },
  { id:12, type:'expense', desc:'Grocery shopping', amount:8500,   cat:'Food',          date:'2026-06-05' },
  { id:13, type:'expense', desc:'Bus pass',          amount:3000,   cat:'Transport',     date:'2026-06-10' },
  { id:14, type:'income',  desc:'Freelance project', amount:25000,  cat:'Freelance',     date:'2026-06-12' },
  { id:15, type:'expense', desc:'Electricity bill',  amount:6000,   cat:'Utilities',     date:'2026-06-13' },
  { id:16, type:'expense', desc:'Gym membership',   amount:4500,   cat:'Health',        date:'2026-06-14' },
];

const DEFAULT_BUDGETS = {
  Food:13000, Transport:5000, Housing:50000,
  Entertainment:8000, Health:10000, Shopping:12000,
  Utilities:10000, Other:5000
};


/* ============================================================
   STATE
   ============================================================ */
let charts    = {};
const now     = new Date();
let selYear   = now.getFullYear();
let selMonth  = now.getMonth();
let activeTab = 'monthly';

// These will be overwritten by loadFromStorage() on startup
let transactions = [...DEFAULT_TRANSACTIONS];
let nextId       = 17;
let budgets      = { ...DEFAULT_BUDGETS };
let budgetDraft  = { ...budgets };

let formState = {
  type:   'expense',
  desc:   '',
  amount: '',
  cat:    'Food',
  date:   now.toISOString().split('T')[0]
};


/* ============================================================
   LOCALSTORAGE — SAVE & LOAD
   ============================================================ */

/**
 * Save current state to localStorage.
 * Called every time transactions or budgets change.
 *
 * JSON.stringify() converts JavaScript objects/arrays into a string
 * because localStorage can only store strings.
 *
 * Example:
 *   [{ id:1, type:'income', amount:5000 }]
 *   becomes → '[{"id":1,"type":"income","amount":5000}]'
 */
function saveToStorage() {
  try {
    localStorage.setItem('tracker_transactions', JSON.stringify(transactions));
    localStorage.setItem('tracker_budgets',      JSON.stringify(budgets));
    localStorage.setItem('tracker_nextId',       String(nextId));
    // Show a tiny "Saved" flash in the header
    showSavedBadge();
  } catch (e) {
    // This can fail if localStorage is full (very unlikely for a tracker)
    console.error('Could not save to localStorage:', e);
  }
}

/**
 * Load state from localStorage on page startup.
 * If nothing is saved yet (first time), use the default sample data.
 *
 * JSON.parse() converts the stored string back into a JavaScript object/array.
 */
function loadFromStorage() {
  try {
    const savedTx      = localStorage.getItem('tracker_transactions');
    const savedBudgets = localStorage.getItem('tracker_budgets');
    const savedNextId  = localStorage.getItem('tracker_nextId');

    // Only overwrite defaults if saved data actually exists
    if (savedTx)      transactions = JSON.parse(savedTx);
    if (savedBudgets) budgets      = JSON.parse(savedBudgets);
    if (savedNextId)  nextId       = parseInt(savedNextId, 10);

    budgetDraft = { ...budgets };

    console.log(`Loaded ${transactions.length} transactions from localStorage.`);
  } catch (e) {
    console.error('Could not load from localStorage:', e);
    // If loading fails, fall back to default sample data (already set above)
  }
}

/**
 * Clear ALL saved data from localStorage and reset to defaults.
 * Useful for testing or starting fresh.
 */
function clearStorage() {
  if (!confirm('This will delete ALL your saved data. Are you sure?')) return;
  localStorage.removeItem('tracker_transactions');
  localStorage.removeItem('tracker_budgets');
  localStorage.removeItem('tracker_nextId');
  transactions = [...DEFAULT_TRANSACTIONS];
  budgets      = { ...DEFAULT_BUDGETS };
  budgetDraft  = { ...budgets };
  nextId       = 17;
  render();
}

/**
 * Export all transactions to a JSON file the user can download and keep.
 * This is a manual backup — useful if they want to move to another browser.
 */
function exportJSON() {
  const data = { transactions, budgets, nextId, exportedAt: new Date().toISOString() };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `tracker-backup-${now.toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Import data from a previously exported JSON backup file.
 * Creates a hidden file input, triggers it, reads the file, and restores data.
 */
function importJSON() {
  const input    = document.createElement('input');
  input.type     = 'file';
  input.accept   = '.json';
  input.onchange = (e) => {
    const file   = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data   = JSON.parse(ev.target.result);
        // Validate that it looks like our backup format
        if (!data.transactions || !Array.isArray(data.transactions)) {
          alert('Invalid backup file.');
          return;
        }
        transactions = data.transactions;
        budgets      = data.budgets      || { ...DEFAULT_BUDGETS };
        nextId       = data.nextId       || transactions.length + 1;
        budgetDraft  = { ...budgets };
        saveToStorage();
        render();
        alert(`Imported ${transactions.length} transactions successfully!`);
      } catch {
        alert('Could not read the file. Make sure it is a valid backup.');
      }
    };
    reader.readAsText(file);
  };
  input.click();
}

/** Show a brief "Saved" indicator in the page title */
function showSavedBadge() {
  const badge = document.getElementById('saved-badge');
  if (!badge) return;
  badge.style.opacity = '1';
  setTimeout(() => { badge.style.opacity = '0'; }, 1500);
}

/**
 * Show how much localStorage space is being used.
 * Useful for understanding storage consumption.
 */
function getStorageUsage() {
  const txSize  = (localStorage.getItem('tracker_transactions') || '').length;
  const budSize = (localStorage.getItem('tracker_budgets')      || '').length;
  const totalKB = ((txSize + budSize) / 1024).toFixed(2);
  return `${totalKB} KB used (${transactions.length} transactions)`;
}


/* ============================================================
   UTILITY FUNCTIONS
   ============================================================ */
function fmt(n) {
  return 'LKR ' + Math.round(n).toLocaleString();
}

function key(year, monthIndex) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}


/* ============================================================
   DATA FUNCTIONS
   ============================================================ */
function txForMonth(y, m) {
  return transactions.filter(t => t.date.startsWith(key(y, m)));
}

function summaryFor(y, m) {
  const tx  = txForMonth(y, m);
  const inc = tx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const exp = tx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  return { inc, exp, bal: inc - exp, savings: inc > 0 ? Math.round((inc - exp) / inc * 100) : 0, tx };
}

function expByCat(tx) {
  const m = {};
  tx.filter(t => t.type === 'expense').forEach(t => { m[t.cat] = (m[t.cat] || 0) + t.amount; });
  return m;
}

function allMonths() {
  return [...new Set(transactions.map(t => t.date.slice(0, 7)))].sort();
}


/* ============================================================
   CHART FUNCTIONS
   ============================================================ */
function destroyChart(k) {
  if (charts[k]) { charts[k].destroy(); delete charts[k]; }
}

function buildCharts(tx, y, m) {
  const cat    = expByCat(tx);
  const labels = Object.keys(cat);
  const vals   = Object.values(cat);

  destroyChart('donut');
  const dc = document.getElementById('donutChart');
  if (dc && labels.length) {
    charts.donut = new Chart(dc, {
      type: 'doughnut',
      data: { labels, datasets: [{ data: vals, backgroundColor: CHART_COLORS.slice(0, labels.length), borderWidth: 0 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ` ${c.label}: ${fmt(c.raw)}` } } } }
    });
    const leg = document.getElementById('catLegend');
    if (leg) leg.innerHTML = labels.map((l, i) => `<span><span class="legend-dot" style="background:${CHART_COLORS[i % CHART_COLORS.length]}"></span>${l}: ${fmt(cat[l])}</span>`).join('');
  }

  const mos      = allMonths();
  const curIdx   = mos.indexOf(key(y, m));
  const incData  = mos.map(mo => { const [yr, mn] = mo.split('-'); return summaryFor(+yr, +mn - 1).inc; });
  const expData  = mos.map(mo => { const [yr, mn] = mo.split('-'); return summaryFor(+yr, +mn - 1).exp; });
  const mlabels  = mos.map(mo => { const [yr, mn] = mo.split('-'); return SHORT[+mn - 1] + ' ' + yr.slice(2); });

  destroyChart('trend');
  const tc = document.getElementById('trendChart');
  if (tc) {
    charts.trend = new Chart(tc, {
      type: 'bar',
      data: {
        labels: mlabels,
        datasets: [
          { label: 'Income',   data: incData,  backgroundColor: mos.map((_, i) => i === curIdx ? '#1D9E75' : '#9FE1CB'), borderRadius: 4 },
          { label: 'Expenses', data: expData, backgroundColor: mos.map((_, i) => i === curIdx ? '#D85A30' : '#F5C4B3'), borderRadius: 4 }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false }, ticks: { color: '#888', font: { size: 11 }, autoSkip: false, maxRotation: 0 } }, y: { grid: { color: 'rgba(0,0,0,.06)' }, ticks: { color: '#888', font: { size: 11 }, callback: v => 'LKR ' + Math.round(v / 1000) + 'K' } } } }
    });
  }
}


/* ============================================================
   EVENT HANDLERS
   ============================================================ */
function prevMonth() { if (selMonth === 0) { selMonth = 11; selYear--; } else selMonth--; render(); }
function nextMonth() { if (selMonth === 11) { selMonth = 0; selYear++; } else selMonth++; render(); }
function goMonth(mo) { const [y, m] = mo.split('-'); selYear = +y; selMonth = +m - 1; render(); }

function delTx(id) {
  transactions = transactions.filter(t => t.id !== id);
  saveToStorage(); // ← save after every delete
  render();
}

function setTab(tab, btn) {
  activeTab = tab;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  budgetDraft = { ...budgets };
  render();
}

function setFormType(type) {
  formState.type = type;
  formState.cat  = CATS[type][0];
  renderAddSection();
}

function addTx() {
  const { type, desc, amount, cat, date } = formState;
  if (!desc.trim() || !amount || parseFloat(amount) <= 0) {
    alert('Please enter a description and a valid amount.');
    return;
  }
  transactions.push({ id: nextId++, type, desc: desc.trim(), amount: parseFloat(amount), cat, date });
  saveToStorage(); // ← save after every add
  formState.desc = ''; formState.amount = '';
  activeTab = 'monthly';
  document.querySelectorAll('.tab-btn').forEach((b, i) => b.classList.toggle('active', i === 0));
  render();
}

function saveBudgets() {
  budgets = { ...budgetDraft };
  saveToStorage(); // ← save after budget change
  render();
}


/* ============================================================
   RENDER FUNCTIONS
   ============================================================ */
function renderAddSection() {
  const cats = CATS[formState.type];
  const el   = document.getElementById('addSection');
  if (!el) return;
  el.innerHTML = `
    <div class="card">
      <div class="card-title"><i class="ti ti-plus"></i> Add transaction</div>
      <div class="type-toggle">
        <button class="type-btn income ${formState.type === 'income' ? 'active' : ''}" onclick="setFormType('income')"><i class="ti ti-arrow-down-circle"></i> Income</button>
        <button class="type-btn expense ${formState.type === 'expense' ? 'active' : ''}" onclick="setFormType('expense')"><i class="ti ti-arrow-up-circle"></i> Expense</button>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Description</label><input type="text" placeholder="e.g. Grocery shopping" value="${formState.desc}" oninput="formState.desc=this.value"/></div>
        <div class="form-group"><label>Amount (LKR)</label><input type="number" placeholder="0" value="${formState.amount}" min="0" oninput="formState.amount=this.value"/></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Category</label>
          <select onchange="formState.cat=this.value">${cats.map(c => `<option value="${c}" ${formState.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
        </div>
        <div class="form-group"><label>Date</label><input type="date" value="${formState.date}" onchange="formState.date=this.value"/></div>
      </div>
      <button class="add-btn" onclick="addTx()"><i class="ti ti-plus"></i> Add ${formState.type}</button>
    </div>`;
}

function render() {
  const app    = document.getElementById('app');
  const mos    = allMonths();
  const curKey = key(selYear, selMonth);
  const { inc, exp, bal, savings, tx } = summaryFor(selYear, selMonth);
  const hasPrev   = mos.some(m => m < curKey);
  const hasNext   = mos.some(m => m > curKey);
  const curIdx    = mos.indexOf(curKey);
  const prevS     = curIdx > 0 ? (() => { const [y, m] = mos[curIdx - 1].split('-'); return summaryFor(+y, +m - 1); })() : null;
  const catSpend  = expByCat(tx);
  const budgetAlerts = CATS.expense.filter(cat => { const spent = catSpend[cat] || 0; const b = budgets[cat] || 0; return b > 0 && spent >= b * 0.8; });

  // Update storage usage display in footer
  const usageEl = document.getElementById('storage-usage');
  if (usageEl) usageEl.textContent = getStorageUsage();

  if (activeTab === 'add') {
    app.innerHTML = `<div id="addSection"></div>`;
    renderAddSection();
    return;
  }

  if (activeTab === 'budgets') {
    const mcs = expByCat(txForMonth(selYear, selMonth));
    app.innerHTML = `
      <div class="card">
        <div class="card-title"><i class="ti ti-target"></i> Monthly budgets — ${MONTHS[selMonth]} ${selYear}</div>
        <p style="font-size:12px;color:#888;margin-bottom:1rem">Set limits per category. Bars show usage this month.</p>
        ${CATS.expense.map(cat => {
          const spent  = mcs[cat] || 0;
          const budget = budgetDraft[cat] || 0;
          const pct    = budget > 0 ? Math.min(100, Math.round(spent / budget * 100)) : 0;
          const color  = pct >= 100 ? '#E24B4A' : pct >= 80 ? '#BA7517' : '#1D9E75';
          return `<div class="budget-row">
            <div class="budget-info">
              <div class="budget-name">${cat}</div>
              <div class="budget-amounts">${fmt(spent)} spent of ${fmt(budget)} budget</div>
              <div class="budget-bar-wrap"><div class="budget-bar" style="width:${pct}%;background:${color}"></div></div>
            </div>
            <span class="budget-pct" style="color:${color}">${pct}%</span>
            <input class="budget-input" type="number" min="0" value="${budget}" oninput="budgetDraft['${cat}']=+this.value" placeholder="Set budget"/>
          </div>`;
        }).join('')}
        <button class="save-btn" onclick="saveBudgets()"><i class="ti ti-check"></i> Save budgets</button>
      </div>`;
    return;
  }

  app.innerHTML = `
    <div class="month-nav">
      <button class="nav-arrow" onclick="prevMonth()" ${!hasPrev ? 'disabled' : ''}><i class="ti ti-chevron-left"></i> Prev</button>
      <div>
        <div class="month-label">${MONTHS[selMonth]} ${selYear}</div>
        <div class="month-sub">${tx.length} transaction${tx.length !== 1 ? 's' : ''}</div>
      </div>
      <button class="nav-arrow" onclick="nextMonth()" ${!hasNext ? 'disabled' : ''}>Next <i class="ti ti-chevron-right"></i></button>
    </div>

    <div class="month-pills">
      ${mos.map(mo => { const [y, mn] = mo.split('-'); return `<button class="pill ${mo === curKey ? 'active' : ''}" onclick="goMonth('${mo}')">${SHORT[+mn - 1]} ${y.slice(2)}</button>`; }).join('')}
      ${!mos.includes(curKey) ? `<button class="pill active">${SHORT[selMonth]} ${String(selYear).slice(2)}</button>` : ''}
    </div>

    ${budgetAlerts.length ? `<div style="margin-bottom:1rem">${budgetAlerts.map(cat => {
      const spent = catSpend[cat] || 0; const b = budgets[cat] || 0; const pct = Math.round(spent / b * 100); const over = pct >= 100;
      return `<div class="budget-alert ${over ? 'over' : 'warn'}"><i class="ti ti-alert-triangle"></i><span><strong>${cat}</strong> ${over ? `over budget! Spent ${fmt(spent)} of ${fmt(b)}` : `at ${pct}% of budget (${fmt(spent)} / ${fmt(b)})`}</span></div>`;
    }).join('')}</div>` : ''}

    <div class="summary-grid">
      <div class="metric"><div class="metric-label">Income</div><div class="metric-value" style="color:#0F6E56">${fmt(inc)}</div></div>
      <div class="metric"><div class="metric-label">Expenses</div><div class="metric-value" style="color:#993C1D">${fmt(exp)}</div></div>
      <div class="metric"><div class="metric-label">Balance</div><div class="metric-value" style="color:${bal >= 0 ? '#0F6E56' : '#993C1D'}">${fmt(bal)}</div></div>
      <div class="metric"><div class="metric-label">Savings rate</div><div class="metric-value" style="color:${savings >= 20 ? '#0F6E56' : savings >= 0 ? '#BA7517' : '#993C1D'}">${savings}%</div></div>
    </div>

    <div class="two-col">
      <div class="card">
        <div class="card-title"><i class="ti ti-chart-pie"></i> Spending breakdown</div>
        <div class="legend" id="catLegend"></div>
        ${tx.filter(t => t.type === 'expense').length === 0 ? '<div class="empty">No expenses this month</div>' : '<div class="chart-wrap"><canvas id="donutChart"></canvas></div>'}
      </div>
      <div class="card">
        <div class="card-title"><i class="ti ti-trending-up"></i> vs previous month</div>
        ${prevS ? `
          <div class="compare-row"><span class="compare-label">Income</span><div class="compare-bar-wrap"><div class="compare-bar" style="width:${prevS.inc ? Math.min(100, Math.round(inc / prevS.inc * 100)) : 100}%;background:#1D9E75"></div></div><span class="compare-val" style="color:#0F6E56">${inc >= prevS.inc ? '+' : '-'}${Math.abs(Math.round((inc - prevS.inc) / Math.max(prevS.inc, 1) * 100))}%</span></div>
          <div class="compare-row"><span class="compare-label">Expenses</span><div class="compare-bar-wrap"><div class="compare-bar" style="width:${prevS.exp ? Math.min(100, Math.round(exp / prevS.exp * 100)) : 100}%;background:#D85A30"></div></div><span class="compare-val" style="color:#993C1D">${exp >= prevS.exp ? '+' : '-'}${Math.abs(Math.round((exp - prevS.exp) / Math.max(prevS.exp, 1) * 100))}%</span></div>
          <div class="compare-row"><span class="compare-label">Savings %</span><div class="compare-bar-wrap"><div class="compare-bar" style="width:${Math.max(0, savings)}%;background:#378ADD"></div></div><span class="compare-val" style="color:#185FA5">${savings}% <span style="font-size:10px;color:#aaa">vs ${prevS.savings}%</span></span></div>
          <div style="font-size:11px;color:#aaa;margin-top:8px">Compared to ${SHORT[selMonth === 0 ? 11 : selMonth - 1]} ${selMonth === 0 ? selYear - 1 : selYear}</div>
        ` : '<div class="empty" style="font-size:12px">No previous month data</div>'}
      </div>
    </div>

    <div class="card">
      <div class="card-title"><i class="ti ti-target"></i> Budget status — ${MONTHS[selMonth]} ${selYear}</div>
      ${CATS.expense.map(cat => {
        const spent = catSpend[cat] || 0; const budget = budgets[cat] || 0;
        if (!budget && !spent) return '';
        const pct = budget > 0 ? Math.min(100, Math.round(spent / budget * 100)) : 0;
        const color = pct >= 100 ? '#E24B4A' : pct >= 80 ? '#BA7517' : '#1D9E75';
        return `<div style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px"><span style="font-size:13px;font-weight:500">${cat}</span><span style="font-size:12px;color:${color}">${fmt(spent)} / ${budget ? fmt(budget) : 'no limit'} ${budget ? `(${pct}%)` : ''}</span></div><div class="compare-bar-wrap"><div class="compare-bar" style="width:${pct}%;background:${color}"></div></div></div>`;
      }).join('')}
      <div style="margin-top:8px"><button class="save-btn" onclick="document.querySelectorAll('.tab-btn')[2].click()"><i class="ti ti-edit"></i> Edit budgets</button></div>
    </div>

    <div class="card">
      <div class="card-title"><i class="ti ti-chart-bar"></i> All months — income vs expenses</div>
      <div class="legend">
        <span><span class="legend-dot" style="background:#1D9E75"></span>Income</span>
        <span><span class="legend-dot" style="background:#D85A30"></span>Expenses</span>
        <span style="color:#bbb;font-size:11px">(highlighted = selected month)</span>
      </div>
      <div class="chart-wrap"><canvas id="trendChart"></canvas></div>
    </div>

    <div class="card">
      <div class="card-title"><i class="ti ti-list"></i> Transactions — ${MONTHS[selMonth]} ${selYear}</div>
      <div class="tx-list">
        ${tx.length === 0 ? '<div class="empty">No transactions this month</div>' :
          [...tx].sort((a, b) => b.date.localeCompare(a.date)).map(t => `
            <div class="tx-item">
              <div class="tx-icon ${t.type}"><i class="ti ti-${t.type === 'income' ? 'arrow-down' : 'arrow-up'}"></i></div>
              <div class="tx-details">
                <div class="tx-desc">${t.desc}</div>
                <div class="tx-meta"><span class="badge ${t.type}">${t.cat}</span> &nbsp;${t.date}</div>
              </div>
              <div class="tx-amount ${t.type}">${t.type === 'income' ? '+' : '-'}${fmt(t.amount)}</div>
              <button class="tx-del" onclick="delTx(${t.id})" title="Delete"><i class="ti ti-trash"></i></button>
            </div>`).join('')}
      </div>
    </div>
  `;

  setTimeout(() => buildCharts(tx, selYear, selMonth), 50);
}


/* ============================================================
   STARTUP
   ============================================================ */
loadFromStorage(); // ← load saved data first
render();          // ← then draw the UI
