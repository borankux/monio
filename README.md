# Monio

> **AI-Native Personal Finance Dashboard**
> Built for AI agents to manage, analyze, and visualize personal finances through natural language, CLI, and REST API.

Monio is a personal finance tool designed around AI agent workflows. It provides a complete REST API, a CLI tool (`fin`), and a Claude Code skill — so your AI assistant can log expenses, analyze spending, track debts, and give you financial advice in natural language.

No spreadsheets. No manual entry. Just talk to your AI.

## Features

- **Dashboard** — Health score, net worth trend, cashflow warning, quick entry
- **Wallet** — All accounts with balances, credit card usage tracking
- **Transactions** — Full CRUD with filtering (type, category, date range, search) and CSV import
- **Analysis** — Real transaction-based charts with time range selectors and category toggles
- **Debt Roadmap** — Avalanche/snowball payoff strategies with per-debt toggles
- **Spending Insights** — Auto-detected subscriptions, fixed expenses, frequent payees
- **Payment Calendar** — Payday-to-payday cycle view with income and bills
- **CLI** — Quick expense logging, status check, CSV import, transfers
- **Claude Code Skill** — Native integration for AI-driven finance management

## Tech Stack

| Layer | Tech |
|-------|------|
| Framework | Next.js 16 (App Router) |
| Database | SQLite via better-sqlite3 |
| ORM | Drizzle ORM |
| Charts | Recharts |
| Styling | Tailwind CSS v4 |
| UI | Glassmorphism dark theme |
| AI Integration | Claude Code Skill + REST API |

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

## AI Agent Integration

### Claude Code Skill

Monio ships with a built-in Claude Code skill. Copy it to your skills directory:

```bash
cp skills/fin.md ~/.claude/skills/fin/SKILL.md
```

Once installed, Claude Code can manage your finances through natural language:

```
You: "我今天午饭花了 45 块"
Claude: *logs the expense via fin CLI*

You: "我还有多少钱？"
Claude: *runs fin status and gives you a summary*

You: "帮我导入支付宝账单"
Claude: *imports CSV via API*
```

**Trigger phrases:** "记录", "花了", "多少钱", "财务", "余额", "导入账单", "转账", "fin"

### Skill: fin

```yaml
---
name: fin
description: Monio CLI — manage accounts, log expenses, check financial status, import CSV, transfer between accounts.
---
```

#### Commands

```bash
# Quick expense log
fin log "午餐 盒马 45"
fin log "打车去公司 28"
fin log "工资到账 25000"

# Status overview — net worth, days to payday, freedom day
fin status

# Import CSV bank statements
fin import alipay.csv --account 1

# Transfer between accounts
fin transfer 500 --from 1 --to 2
```

### REST API

All data is accessible via REST API for any AI agent or tool to consume:

```bash
# Accounts
GET    /api/accounts
POST   /api/accounts
PATCH  /api/accounts/:id

# Transactions (with filtering)
GET    /api/transactions?type=expense&categoryId=5&dateFrom=2026-04-01&search=盒马
POST   /api/transactions
POST   /api/transactions/import        # CSV import
POST   /api/transactions/transfer      # Account transfer

# Categories
GET    /api/categories
POST   /api/categories

# Debts
GET    /api/debts
POST   /api/debts

# Insights
GET    /api/insights/dashboard          # Full dashboard data
GET    /api/insights/net-worth          # Net worth breakdown
GET    /api/insights/net-worth-trend    # Historical trend
GET    /api/insights/health-score       # Financial health score
GET    /api/insights/days-to-payday     # Payday countdown
GET    /api/insights/freedom-day        # Debt freedom date
GET    /api/insights/cashflow           # Cashflow projection
GET    /api/insights/cashflow-warning   # "Can I survive until payday?"
GET    /api/insights/spending           # Spending breakdown by category
GET    /api/insights/debt-roadmap       # Debt payoff roadmap
GET    /api/insights/payment-calendar   # Upcoming bills calendar
GET    /api/insights/recurring          # Auto-detected subscriptions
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
├── cli/
│   └── fin.ts                # CLI tool
└── skills/
    └── fin.md                # Claude Code skill definition
```

## License

MIT
