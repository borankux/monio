# Frank Finance — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a self-hosted, API-first personal finance engine with SQLite, REST API, computed insights, CSV import, thin web dashboard, and CLI.

**Architecture:** Next.js App Router serves API routes + thin web UI. Drizzle ORM maps 7 SQLite tables. Logic in `src/lib/`, API routes are thin wrappers. Computed insights = pure math.

**Tech Stack:** Next.js 15 (App Router), Drizzle ORM, SQLite (better-sqlite3), Tailwind CSS, Recharts, Vitest

---

## File Structure

```
src/
├── db/
│   ├── index.ts              # DB connection singleton
│   └── schema.ts             # All 7 Drizzle table definitions
├── lib/
│   ├── accounts.ts           # Account CRUD + balance
│   ├── transactions.ts       # Transaction CRUD + transfer
│   ├── categories.ts         # Category CRUD + tree
│   ├── recurring.ts          # Recurring event CRUD
│   ├── debts.ts              # Debt CRUD + amortization
│   ├── goals.ts              # Goal CRUD
│   ├── raw-logs.ts           # Raw log CRUD
│   ├── insights.ts           # Computed insights (pure math)
│   └── import-csv.ts         # CSV parse, dedup, store
├── app/
│   ├── layout.tsx
│   ├── page.tsx              # Dashboard overview
│   ├── globals.css
│   └── api/
│       ├── accounts/         # route.ts + [id]/route.ts
│       ├── transactions/     # route.ts + [id] + transfer/ + import/
│       ├── categories/       # route.ts + [id]/route.ts
│       ├── recurring/        # route.ts + [id]/route.ts
│       ├── debts/            # route.ts + [id]/route.ts + [id]/schedule/
│       ├── goals/            # route.ts + [id]/route.ts
│       ├── logs/             # route.ts + [id]/route.ts
│       └── insights/         # dashboard, cashflow, spending, days-to-payday, net-worth, freedom-day
└── cli/
    └── fin.ts                # CLI entry point
tests/
├── setup.ts                  # In-memory SQLite test helper
├── accounts.test.ts
├── transactions.test.ts
├── categories.test.ts
├── debts.test.ts
├── insights.test.ts
├── import-csv.test.ts
└── smoke.test.ts
```

---

## Tasks

### Task 1: Project Scaffold
- Init Next.js with TypeScript, Tailwind, App Router, src dir
- Install: drizzle-orm, better-sqlite3, drizzle-kit, vitest, @types/better-sqlite3
- Create drizzle.config.ts, vitest.config.ts
- Add scripts: test, db:generate, db:migrate
- Verify `npm run dev` and `npm test` work
- Commit

### Task 2: Database Schema
- Create src/db/schema.ts with all 7 tables (accounts, transactions, categories, recurring, debts, goals, raw_logs) using Drizzle sqliteTable
- Create src/db/index.ts with SQLite connection (WAL mode, foreign keys on)
- Create tests/setup.ts with in-memory SQLite that creates all tables
- Test: create and query an account
- Commit

### Task 3: Accounts Lib + API
- Create src/lib/accounts.ts: createAccount, listAccounts, getAccount, updateAccount, deleteAccount (soft delete)
- Tests for all 5 functions
- API routes: GET/POST /api/accounts, GET/PATCH/DELETE /api/accounts/[id]
- Commit

### Task 4: Categories Lib + API
- Create src/lib/categories.ts: createCategory, listCategories (with tree building), updateCategory, deleteCategory
- Tests for CRUD + tree building with parent/child
- API routes: GET/POST /api/categories, PATCH/DELETE /api/categories/[id]
- Commit

### Task 5: Transactions Lib + API
- Create src/lib/transactions.ts: createTransaction, listTransactions (with date/account/category/type filters), getTransaction, updateTransaction, deleteTransaction
- Tests for income, expense, date filtering, update, delete
- API routes: GET/POST /api/transactions, GET/PATCH/DELETE /api/transactions/[id]
- Commit

### Task 6: Transfer Between Accounts
- Add createTransfer to transactions.ts: creates two linked rows (from=-amount, to=+amount) with transferPairId pointing at each other
- Test transfer creates correct pair
- API route: POST /api/transactions/transfer
- Commit

### Task 7: Recurring, Debts, Goals, Raw Logs Libs + APIs
- Create src/lib/recurring.ts with CRUD (type: salary/rent/subscription/bill)
- Create src/lib/debts.ts with CRUD + calculateFreedomDate (amortization)
- Create src/lib/goals.ts with CRUD (status: want/saving/bought/cancelled)
- Create src/lib/raw-logs.ts with CRUD (processed boolean, transactionId link)
- Tests for each module
- API routes for each
- Commit after each module

### Task 8: Debt Amortization Schedule
- Add getAmortizationSchedule to debts.ts: loops month by month, calculates interest/principal/remaining until debt is paid off
- Test with known values
- API route: GET /api/debts/[id]/schedule
- Commit

### Task 9: Computed Insights
- Create src/lib/insights.ts with pure math functions:
  - getNetWorth: sum(balances) - sum(debts), virtualWealth includes available credit
  - getDaysToPayday: find next salary date, calc days, remaining balance / days
  - getFreedomDay: for each debt calc months to payoff, return latest date
  - getSpendingBreakdown: GROUP BY category for date range
  - getCashflow: project balance N months using recurring income/expenses
- Tests for each function
- API routes: 6 endpoints under /api/insights/ (dashboard aggregates multiple)
- Commit

### Task 10: CSV Import Pipeline
- Create src/lib/import-csv.ts:
  - parseCsv: split lines, map headers to objects
  - importCsv: parse CSV, for each row deduplicate on (date + amount + payee), insert if new
- Tests for import and dedup
- API route: POST /api/transactions/import
- Commit

### Task 11: Web Dashboard
- Update layout.tsx with nav (Frank Finance, 交易 link)
- page.tsx: fetch dashboard insights, show 3 cards (净资产, 距发薪日, 自由日)
- transactions/page.tsx: table of transactions with date, description, payee, amount
- Commit

### Task 12: CLI (fin)
- Create src/cli/fin.ts:
  - `fin log "text"` → POST /api/logs
  - `fin status` → GET insights, print formatted
  - `fin import file.csv` → POST /api/transactions/import
  - `fin transfer 500 --from X --to Y` → POST /api/transactions/transfer
- Add "fin" script to package.json
- Manual test
- Commit

### Task 13: Smoke Test + Final Verification
- Integration test: create account → category → transaction → check insights
- Run all tests: `npx vitest run`
- Verify API with curl
- Commit
