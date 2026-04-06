# Henos Energy ERP System

A fully client-side ERP web application built for **Henos Energy Company Limited**, Ghana.

## Project Structure

```
henos-erp/
├── index.html   — Main HTML shell (login, sidebar, page containers)
├── style.css    — All styles (layout, components, animations, dark mode)
├── app.js       — All application logic (data, rendering, business rules)
└── README.md    — This file
```

## Features

- **Dashboard** — Revenue overview, order tracker donut chart, KPIs
- **Commercial** — Orders, customers, pricing
- **Accounts** — Invoices, expenses, payments, customer balances, P&L
- **Operations** — Order review, mark delivered, delivered orders log, stock, deliveries, suppliers
- **Holding Areas** — ELH, Kumasi, Winneba CDO daily stock entry tables
- **LPG Stations** — Multi-tank gauge dashboard with document expiry tracking
- **EaziGas** — Ghana Cylinder Recirculation Module exchange point tracking
- **Branding & Marketing** — Campaigns and leads pipeline
- **ESG Compliance** — Environmental, Social & Governance activity logging
- **Settings** — Company configuration

## How to Run

Since this is a fully client-side app with no backend, simply open `index.html` in any modern browser:

```bash
# Option 1 — Open directly
open index.html

# Option 2 — Serve locally (recommended to avoid CORS issues)
npx serve .
# or
python3 -m http.server 8080
```

Then visit `http://localhost:8080` in your browser.

## Deploying to GitHub Pages

1. Push all three files (`index.html`, `style.css`, `app.js`) to a GitHub repository
2. Go to **Settings → Pages**
3. Set source to **main branch / root**
4. Your ERP will be live at `https://<your-username>.github.io/<repo-name>/`

## Notes

- All data is stored in-memory — refreshing the page resets all records
- No backend or database required
- Fully responsive — works on desktop, tablet and mobile
- Dark mode supported via the 🌙 toggle button

---

*Henos Energy Company Limited · Energizing Progress · Ghana*
