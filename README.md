# Monio

Personal finance dashboard with glassmorphism UI, debt roadmap, cashflow analysis, and smart insights.

Built with Next.js 16, SQLite, Drizzle ORM, and Recharts.

## Features

- **Dashboard** — Health score, net worth trend, cashflow warning, quick entry
- **Wallet** — All accounts with balances, credit card usage tracking
- **Transactions** — Full CRUD with filtering (type, category, date range, search) and CSV import
- **Analysis** — Real transaction-based charts with time range selectors and category toggles
- **Debt Roadmap** — Avalanche/snowball payoff strategies with per-debt toggles
- **Spending Insights** — Auto-detected subscriptions, fixed expenses, frequent payees
- **Payment Calendar** — Payday-to-payday cycle view with income and bills
- **CLI** — Quick expense logging, status check, CSV import, transfers

## Tech Stack

| Layer | Tech |
|-------|------|
| Framework | Next.js 16 (App Router) |
| Database | SQLite via better-sqlite3 |
| ORM | Drizzle ORM |
| Charts | Recharts |
| Styling | Tailwind CSS v4 |
| UI | Glassmorphism dark theme |

## Getting Started

```bash
# Install dependencies
npm install

# Generate database schema
npm run db:generate

# Run migrations
npm run db:migrate

# Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## CLI Usage

```bash
# Quick expense log
npm run fin log "午餐 盒马 45"

# Status overview
npm run fin status

# Import CSV
npm run fin import alipay.csv --account 1

# Transfer between accounts
npm run fin transfer 500 --from 1 --to 2
```

## Project Structure

```
src/
├── app/
│   ├── page.tsx              # Dashboard
│   ├── wallet/               # Account balances
│   ├── transactions/         # Transaction list + filters
│   ├── analysis/             # Charts with time range selectors
│   ├── debts/                # Debt management
│   ├── recurring/            # Subscription insights
│   └── api/                  # REST API routes
├── components/
│   ├── dashboard/            # Health score, charts, calendar
│   ├── analysis/             # Monthly trends, spending breakdown
│   ├── debts/                # Debt list, form, payments
│   └── layout/               # Navigation
├── db/
│   ├── schema.ts             # Drizzle schema
│   └── index.ts              # Database connection
├── lib/
│   ├── insights.ts           # Financial calculations
│   ├── transactions.ts       # Transaction CRUD
│   └── recurring-insights.ts # Subscription detection
└── cli/
    └── fin.ts                # CLI tool
```

## License

MIT
