# Frank Finance — Personal Finance Engine Design Spec

**Date**: 2026-04-18
**Author**: Frank + Claude
**Status**: Approved

---

## Overview

A self-hosted, API-first personal finance data engine. The core is a REST API that stores and computes financial data. A thin web dashboard provides visual overview. A CLI (`fin`) provides quick access. External AI agents (Claude Code, Cursor, Codex) call the API from outside to add intelligence — the app itself has **no AI, no LLM calls, no AI SDK dependencies**.

**Philosophy**: Capture fast, organize later. The engine is a dumb data store with computed insights (math, not AI). Intelligence lives outside — in the AI tools you use to talk to it. AI can be layered on later.

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                 EXTERNAL CLIENTS                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌─────────┐ │
│  │  Web UI  │  │   CLI    │  │  Claude  │  │ Cursor  │ │
│  │ (Next.js)│  │  (fin)   │  │  Code    │  │ / Codex │ │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬────┘ │
└───────┼──────────────┼──────────────┼──────────────┼──────┘
        │              │              │              │
        ▼              ▼              ▼              ▼
┌─────────────────────────────────────────────────────────┐
│                    REST API (Next.js API Routes)         │
│  /api/accounts  /api/transactions  /api/insights         │
│  /api/debts     /api/goals         /api/categories       │
│  /api/recurring /api/transfers     /api/import           │
│  /api/logs      /api/import-profiles                     │
└───────────────────────────┬─────────────────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        ▼                   ▼                   ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│   Finance    │  │   Compute    │  │   Import     │
│   Engine     │  │   Layer      │  │   Pipeline   │
│              │  │              │  │              │
│ • CRUD       │  │ • Balance    │  │ • CSV parse  │
│ • Validation │  │ • Cash flow  │  │ • Dedup      │
│ • Relations  │  │ • Amortize   │  │ • Transform  │
│              │  │ • Net worth  │  │ • Validate   │
│              │  │ • Stats      │  │              │
└──────┬───────┘  └──────────────┘  └──────────────┘
       │
       ▼
┌──────────────┐
│   SQLite     │
│   (local)    │
│              │
│ Single file  │
│ 7 tables     │
│ CNY only     │
└──────────────┘
```

---

## Tech Stack


| Layer     | Technology                    | Reason                                            |
| --------- | ----------------------------- | ------------------------------------------------- |
| Runtime   | Node.js                       | TypeScript everywhere                             |
| Framework | Next.js (App Router)          | API routes + web UI in one                        |
| ORM       | Drizzle                       | TypeScript-native, great SQLite support           |
| Database  | SQLite                        | Single file, zero config, perfect for single user |
| Charts    | Recharts                      | React-native charting for the web dashboard       |
| Styling   | Tailwind CSS                  | Rapid UI development                              |
| Language  | Chinese (UI) + English (code) | Frank is in China, CNY only                       |


---

## Data Model — 7 Tables

### 1. accounts

Entities that hold money: bank accounts, credit cards, Alipay, WeChat Pay, cash.


| Column       | Type       | Notes                                        |
| ------------ | ---------- | -------------------------------------------- |
| id           | INTEGER PK | Auto-increment                               |
| name         | TEXT       | "招商银行", "支付宝", "Amex"                        |
| type         | TEXT       | checking, savings, credit_card, cash, wallet |
| balance      | REAL       | Cached balance (computed from transactions)  |
| credit_limit | REAL       | Nullable. Only for credit cards.             |
| icon         | TEXT       | Emoji or icon identifier                     |
| color        | TEXT       | Hex color for UI                             |
| is_active    | BOOLEAN    | Soft delete                                  |
| created_at   | TEXT       | ISO 8601                                     |
| notes        | TEXT       | Optional                                     |


**Credit card as last-resort asset**: `credit_limit - balance` = available credit. Counted in "maximum wealth" but flagged as virtual/last-resort.

### 2. transactions

Every money movement: income, expense, transfer.


| Column           | Type       | Notes                                         |
| ---------------- | ---------- | --------------------------------------------- |
| id               | INTEGER PK | Auto-increment                                |
| account_id       | INTEGER FK | → accounts.id                                 |
| category_id      | INTEGER FK | → categories.id (nullable until categorized)  |
| amount           | REAL       | Signed: negative = expense, positive = income |
| type             | TEXT       | income, expense, transfer                     |
| description      | TEXT       | "盒马午餐", "月租"                                  |
| payee            | TEXT       | Who you paid or received from                 |
| date             | TEXT       | ISO 8601 date (the spending date)             |
| source           | TEXT       | manual, import, recurring, log                |
| transfer_pair_id | INTEGER    | Links two transfer transactions               |
| notes            | TEXT       | Optional                                      |
| created_at       | TEXT       | ISO 8601                                      |
| updated_at       | TEXT       | ISO 8601                                      |


**Transfers**: Two rows linked by `transfer_pair_id`. Example: move ¥500 from bank to Alipay creates a -¥500 row (bank) and +¥500 row (Alipay) with same `transfer_pair_id`.

### 3. categories

Spending buckets for budgeting and stats.


| Column         | Type       | Notes                             |
| -------------- | ---------- | --------------------------------- |
| id             | INTEGER PK | Auto-increment                    |
| name           | TEXT       | "餐饮", "交通", "房租"                  |
| type           | TEXT       | income, expense, transfer         |
| parent_id      | INTEGER FK | → categories.id (subcategories)   |
| icon           | TEXT       | Emoji                             |
| color          | TEXT       | Hex                               |
| budget_monthly | REAL       | Default monthly budget (nullable) |
| sort_order     | INTEGER    | Display order                     |
| is_active      | BOOLEAN    | Soft delete                       |


### 4. recurring

Salary, rent, subscriptions, bills — predictable repeating events.


| Column          | Type       | Notes                                          |
| --------------- | ---------- | ---------------------------------------------- |
| id              | INTEGER PK | Auto-increment                                 |
| description     | TEXT       | "工资", "房租", "Netflix"                          |
| amount          | REAL       | Signed (positive = income, negative = expense) |
| account_id      | INTEGER FK | → accounts.id (which account)                  |
| category_id     | INTEGER FK | → categories.id                                |
| frequency       | TEXT       | monthly, weekly, yearly                        |
| next_date       | TEXT       | Next occurrence date                           |
| monthly_due_day | INTEGER    | Day of month (e.g., 25 for salary, 1 for rent) |
| type            | TEXT       | salary, rent, subscription, bill               |
| is_active       | BOOLEAN    |                                                |
| created_at      | TEXT       | ISO 8601                                       |


Subscriptions are counted as fixed monthly expenses for cash flow forecasting.

### 5. debts

Loans, credit card balances, money owed.


| Column          | Type       | Notes                                 |
| --------------- | ---------- | ------------------------------------- |
| id              | INTEGER PK | Auto-increment                        |
| name            | TEXT       | "房贷", "借呗", "信用卡"                     |
| type            | TEXT       | loan, credit_card, personal_debt      |
| total_amount    | REAL       | Original debt amount                  |
| remaining       | REAL       | Current remaining balance             |
| interest_rate   | REAL       | Annual rate (nullable)                |
| monthly_payment | REAL       | Fixed monthly payment                 |
| monthly_due_day | INTEGER    | Payment due day                       |
| start_date      | TEXT       | When the debt started                 |
| freedom_date    | TEXT       | Computed: when debt is fully paid off |
| account_id      | INTEGER FK | → accounts.id (linked account)        |
| is_active       | BOOLEAN    |                                       |
| notes           | TEXT       |                                       |


**Freedom day calculation**: Amortization schedule based on `remaining`, `monthly_payment`, and `interest_rate`. Recomputed on every update.

### 6. goals

Things you want to buy, savings targets.


| Column        | Type       | Notes                               |
| ------------- | ---------- | ----------------------------------- |
| id            | INTEGER PK | Auto-increment                      |
| name          | TEXT       | "PS5", "旅行", "应急基金"                 |
| target_amount | REAL       | How much it costs                   |
| saved_amount  | REAL       | How much saved so far               |
| target_date   | TEXT       | When you want to have it (nullable) |
| priority      | TEXT       | low, medium, high                   |
| status        | TEXT       | want, saving, bought, cancelled     |
| notes         | TEXT       | Optional                            |
| created_at    | TEXT       | ISO 8601                            |


### 7. raw_logs

Staging area for quick capture. External agents process these into transactions.


| Column         | Type       | Notes                                        |
| -------------- | ---------- | -------------------------------------------- |
| id             | INTEGER PK | Auto-increment                               |
| raw_text       | TEXT       | "午餐 盒马 45"                                   |
| timestamp      | TEXT       | Exact time of logging (= spending timestamp) |
| processed      | BOOLEAN    | Default false                                |
| transaction_id | INTEGER FK | → transactions.id (set after processing)     |
| created_at     | TEXT       | ISO 8601                                     |


**Workflow**: `fin log "text"` → saves to raw_logs with timestamp → external agent reads unprocessed logs via `GET /api/logs?processed=false`, creates structured transactions via `POST /api/transactions`, marks log as processed via `PATCH /api/logs/:id`.

---

## API Endpoints

### Accounts


| Method | Endpoint          | Description                       |
| ------ | ----------------- | --------------------------------- |
| GET    | /api/accounts     | List all active accounts          |
| POST   | /api/accounts     | Create account                    |
| GET    | /api/accounts/:id | Account detail + computed balance |
| PATCH  | /api/accounts/:id | Update account                    |
| DELETE | /api/accounts/:id | Deactivate account                |


### Transactions


| Method | Endpoint                   | Description                                         |
| ------ | -------------------------- | --------------------------------------------------- |
| GET    | /api/transactions          | List (filters: date range, account, category, type) |
| POST   | /api/transactions          | Create transaction                                  |
| POST   | /api/transactions/transfer | Transfer between accounts (creates pair)            |
| POST   | /api/transactions/import   | CSV bulk import                                     |
| GET    | /api/transactions/:id      | Detail                                              |
| PATCH  | /api/transactions/:id      | Update (re-categorize, edit)                        |
| DELETE | /api/transactions/:id      | Delete                                              |


### Raw Logs


| Method | Endpoint      | Description                              |
| ------ | ------------- | ---------------------------------------- |
| GET    | /api/logs     | List all (filter: processed/unprocessed) |
| POST   | /api/logs     | Create raw log (quick capture)           |
| GET    | /api/logs/:id | Detail                                   |
| PATCH  | /api/logs/:id | Update (mark processed, link transaction) |


### Categories


| Method | Endpoint            | Description               |
| ------ | ------------------- | ------------------------- |
| GET    | /api/categories     | List all (tree structure) |
| POST   | /api/categories     | Create                    |
| PATCH  | /api/categories/:id | Update                    |
| DELETE | /api/categories/:id | Deactivate                |


### Recurring


| Method | Endpoint           | Description                         |
| ------ | ------------------ | ----------------------------------- |
| GET    | /api/recurring     | List all active                     |
| POST   | /api/recurring     | Create (salary, rent, subscription) |
| PATCH  | /api/recurring/:id | Update                              |
| DELETE | /api/recurring/:id | Stop                                |


### Debts


| Method | Endpoint                | Description                 |
| ------ | ----------------------- | --------------------------- |
| GET    | /api/debts              | List all                    |
| POST   | /api/debts              | Create                      |
| PATCH  | /api/debts/:id          | Update (payment, remaining) |
| GET    | /api/debts/:id/schedule | Amortization schedule       |
| DELETE | /api/debts/:id          | Deactivate                  |


### Goals


| Method | Endpoint         | Description          |
| ------ | ---------------- | -------------------- |
| GET    | /api/goals       | List all             |
| POST   | /api/goals       | Create               |
| PATCH  | /api/goals/:id   | Update               |
| DELETE | /api/goals/:id   | Cancel               |


### Insights (computed, no AI — pure math)


| Method | Endpoint                     | Description                                    |
| ------ | ---------------------------- | ---------------------------------------------- |
| GET    | /api/insights/dashboard      | Full dashboard snapshot                        |
| GET    | /api/insights/cashflow       | Cash flow projection (query: months=N)         |
| GET    | /api/insights/spending       | Spending breakdown by category (query: period) |
| GET    | /api/insights/days-to-payday | Days until next salary + max daily spend       |
| GET    | /api/insights/net-worth      | Total wealth including virtual credit          |
| GET    | /api/insights/freedom-day    | Combined debt freedom date                     |


---

## Import Pipeline

CSV imports follow a 5-step pipeline:

1. **Drop CSV** — file upload via API or CLI (`fin import statement.csv`)
2. **Parse & Map** — first import per bank source: user maps CSV columns to schema fields. Saved as a "bank profile" for future auto-detection.
3. **Deduplicate** — match on (date + amount + payee). Existing match → skip.
4. **Store** — saved to SQLite. Categorization can be done by external agents afterward.

**Supported sources**: Alipay CSV, WeChat Pay CSV, bank statements (configurable column mapping).

---

## CLI Commands (`fin`)

The CLI is a thin REST client. No AI, no smarts — just sends requests to the API.

```bash
# Quick capture (saves to raw_logs)
fin log "午餐 盒马 45"
fin log "打车 28"

# Import CSV
fin import statement.csv --account "招商银行"

# Transfer between accounts
fin transfer 500 --from bank --to alipay

# Status overview (computed insights)
fin status

# CRUD operations
fin accounts list
fin transactions list --month 2026-04
fin debts list
fin goals list
```

---

## Key Feature Details

### Days to Payday + Max Daily Spend

1. Find next salary date from `recurring` (type=salary)
2. Calculate days from today to next salary
3. Sum fixed expenses (rent, subscriptions, debt payments) until then
4. Remaining = account balance - fixed expenses
5. Max daily spend = remaining / days to payday

### Freedom Day (Debt Payoff)

1. For each debt: amortization calculation (remaining, monthly_payment, interest_rate)
2. Combined freedom day = when ALL debts reach zero
3. Supports snowball (smallest first) and avalanche (highest interest first) strategies

### Net Worth + Virtual Wealth

- Net worth = SUM(account balances) - SUM(debt remaining)
- Virtual wealth = net worth + SUM(available credit on credit cards)
- Available credit = credit_limit - balance (for credit card accounts)

### "Should I Buy This?" (Goal Evaluation)

External AI agents can evaluate goals by pulling data from the insights endpoints and applying their own analysis. The app provides the data; the agent provides the judgment.

---

## Scope — v1 Only

**In scope:**

- 7 core tables (accounts, transactions, categories, recurring, debts, goals, raw_logs)
- REST API (all endpoints above)
- Computed insights (cash flow, net worth, days-to-payday, freedom day — pure math)
- CSV import pipeline with dedup and column mapping profiles
- Thin web dashboard (charts + read-only views)
- CLI (`fin`) for quick access
- CNY only, single user, single currency
- **No AI, no LLM calls, no SDK dependencies** — intelligence is external

**Out of scope (future):**

- AI integration (Claude API for auto-categorization, insights narratives, goal evaluation)
- Investment/portfolio tracking
- Multi-currency
- Double-entry bookkeeping
- Multi-user / sharing
- Mobile app
- Bank API auto-sync (Plaid etc.)
- Bill negotiation

