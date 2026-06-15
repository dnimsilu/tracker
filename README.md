# Monthly Savings Tracker — VS Code Project

A beginner-friendly personal finance tracker built with plain HTML, CSS, and JavaScript.
No frameworks, no build tools, no installation required.

---

## Project structure

```
savings-tracker-vscode/
├── index.html   ← Page structure and external library links
├── style.css    ← All visual styling with detailed comments
├── app.js       ← All logic, data, and rendering with detailed comments
└── README.md    ← This file
```

---

## How to run

1. Open the `savings-tracker-vscode` folder in VS Code
2. Install the **Live Server** extension (by Ritwick Dey)
3. Right-click `index.html` → **Open with Live Server**
4. The app opens in your browser at `http://127.0.0.1:5500`

Or simply double-click `index.html` to open it directly in your browser.

---

## How data is stored

Data lives in JavaScript variables in memory (RAM).
**Closing or refreshing the tab erases all data.**

To make data persist between sessions, see the `localStorage` section
at the bottom of `app.js` — it is commented out with instructions.

### Storage capacity
| Storage type     | Limit         | Notes                          |
|-----------------|---------------|--------------------------------|
| Browser memory  | ~1–4 GB       | Lost on refresh                |
| localStorage    | ~5–10 MB      | Survives refresh, per browser  |

5 MB of localStorage can hold roughly 10,000–50,000 transactions for this app.

---

## Key concepts used

| Concept              | Where to find it         |
|----------------------|--------------------------|
| Array methods        | `filter`, `map`, `reduce` in `summaryFor()` and `expByCat()` |
| Template literals    | All `render()` HTML strings (backtick strings with `${}`)     |
| State + render pattern | Every function ends with `render()`                        |
| CSS Grid             | `.summary-grid`, `.two-col`, `.form-row` in style.css         |
| Chart.js             | `buildCharts()` in app.js                                     |
| Ternary operator     | Color selection: `pct >= 100 ? red : pct >= 80 ? amber : green` |
| Spread operator      | `{ ...budgets }` for copying objects                          |
| Set for deduplication | `allMonths()` uses `new Set()` to remove duplicate months   |

---

## How to extend this project

- **Add localStorage persistence**: uncomment the `saveToStorage` / `loadFromStorage`
  functions at the bottom of `app.js`
- **Add more categories**: edit the `CATS` object at the top of `app.js`
- **Change currency**: replace `'LKR '` in the `fmt()` function
- **Add more charts**: create a new canvas in the render function and call
  `new Chart(...)` inside `buildCharts()`
- **Add CSV export**: loop over `transactions` and build a comma-separated string,
  then trigger a download using a data URL

---

## Recommended VS Code extensions

- **Live Server** — instant browser reload on file save
- **Prettier** — auto-formats your code
- **ESLint** — highlights JavaScript errors
- **Color Highlight** — shows color previews next to hex codes like `#1D9E75`
