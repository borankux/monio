# Frank Finance Dashboard Upgrade Design

## Overview

Upgrade the Frank Finance app from a basic text-only dashboard to a visually rich, glassmorphism-styled financial management hub with debt payoff roadmap, cashflow projection, spending analysis, and a financial health score.

## Current State

- **2 pages**: Dashboard (`/`) and Transactions (`/transactions`)
- **No component library**: All UI is raw Tailwind in page files
- **No charts**: Insights library computes data but has no visual output
- **No client interactivity**: Server-rendered only, data entry via CLI
- **Tech**: Next.js 16 + React 19 + Tailwind v4 + SQLite + Drizzle ORM

## Design Decisions

### UI Style: Glassmorphism (玻璃拟态)
- Dark theme base with translucent frosted-glass cards
- Subtle gradient backgrounds, blur effects, soft borders
- References: Apple Card app, modern fintech dashboards
- Keep zinc-950 dark base, add gradient mesh backgrounds

### Tech Additions
- **shadcn/ui** — Button, Card, Progress, Tabs, Badge, Dialog primitives
- **Recharts** — Chart library (React-based, composable, good for dashboards)
- **Lucide React** — Icons (shadcn's default icon set)
- **Client components** where needed for interactivity (charts, tabs, dialogs)

## Pages & Features

### Page 1: Dashboard (`/`) — Redesigned

**Layout**: Full-width grid with gradient mesh background

**Row 1: Health Score + Key Metrics (4 cards)**
- **Financial Health Score**: Circular gauge (0-100), color gradient red→yellow→green
  - Formula: weighted score from debt ratio (40%), savings rate (30%), cash runway (20%), debt trend (10%)
  - Below gauge: one-line status text ("稳步改善中" / "需要关注")
- **Net Worth (净资产)**: Big number, delta from last month, sparkline
- **Days to Payday (距发薪日)**: Countdown number, max daily spend
- **Monthly Free Cash (本月可用)**: Income minus fixed obligations, real-time remaining

**Row 2: Debt Payoff Roadmap (full width)**
- Overall progress bar: total repaid / total owed
- Each debt as a row:
  - Name, remaining amount, progress bar (color-coded by interest rate: red=high, blue=none)
  - Monthly payment amount
  - Projected payoff date
  - Snowball vs Avalanche toggle (switches order and dates)
- Sort by: interest rate (avalanche) or balance (snowball) or custom
- Summary: "按当前速度，全部还清: YYYY年MM月"

**Row 3: Monthly Cashflow (2/3 width) + Payment Calendar (1/3 width)**
- **Cashflow Chart**: Bar chart (Recharts), income vs expenses by month, 6-month view
  - Bars: green for income, red for expenses
  - Line overlay: projected balance
- **Payment Calendar**: Mini calendar for current month
  - Dots/badges on dates with upcoming payments
  - Click date → see what's due
  - Color: red if payment overdue, yellow if within 3 days, green if future

### Page 2: Transactions (`/transactions`) — Enhanced

- Keep the table but add filters (date range, account, type, category)
- Add pagination (currently limited to 50)
- Amount column with color coding (already has this)

### Page 3: Spending Analysis (`/analysis`) — New

**Layout**: Tabbed view

**Tab 1: Spending Breakdown**
- Donut/pie chart by category
- Below: ranked list with amount, percentage, count
- Date range selector (this month / last 3 months / custom)

**Tab 2: Monthly Trends**
- Stacked bar chart or area chart by category over time
- Highlight anomalies: months where a category spiked >50% vs average
- Show anomaly as red badge with tooltip

**Tab 3: Income vs Expenses**
- Monthly bar chart comparison
- Running net savings line

### Page 4: Debts (`/debts`) — New

- Full debt management page
- List of all debts with expandable details
- Add/edit debt form (Dialog)
- Record payment against debt (updates remaining amount)
- Payoff strategy simulator (input extra payment, see accelerated dates)

## New API Endpoints

| Endpoint | Purpose |
|----------|---------|
| `GET /api/insights/health-score` | Financial health score (0-100) |
| `GET /api/insights/debt-roadmap?strategy=snowball\|avalanche` | Ordered debt payoff plan with dates |
| `GET /api/insights/payment-calendar?month=YYYY-MM` | Payments due in a month |
| `PATCH /api/debts/[id]` | Update debt (e.g., record payment, edit amount) |

## New Insight Functions (in `src/lib/insights.ts`)

### `getHealthScore()`
```
- debtToIncomeRatio = totalDebt / annualIncome (weight: 40%)
  - <30% = great, 30-50% = ok, 50-80% = warning, >80% = danger
- savingsRate = monthlySavings / monthlyIncome (weight: 30%)
  - >20% = great, 10-20% = ok, 0-10% = warning, <0% = danger
- cashRunway = totalCash / monthlyFixedExpenses (weight: 20%)
  - >3 months = great, 1-3 = ok, <1 = warning
- debtTrend = isRemainingDecreasing(3 months) (weight: 10%)
  - yes = good, no = bad
- Score = weighted average, mapped to 0-100
```

### `getDebtRoadmap(strategy: 'snowball' | 'avalanche')`
```
- Sort debts by strategy (snowball: smallest balance first, avalanche: highest interest first)
- For each debt: calculate months to payoff, payoff date
- Total freedom date = max of all payoff dates
- Return ordered list with projections
```

### `getPaymentCalendar(month: string)`
```
- From recurring table: get all active recurring events for the month
- From debts: get monthlyDueDay for each active debt
- Return array of { date, items: [{name, amount, type}] }
```

## Component Structure

```
src/
  components/
    ui/              (shadcn primitives)
      button.tsx
      card.tsx
      progress.tsx
      tabs.tsx
      badge.tsx
      dialog.tsx
    dashboard/
      health-score.tsx
      net-worth-card.tsx
      payday-card.tsx
      free-cash-card.tsx
      debt-roadmap.tsx
      cashflow-chart.tsx
      payment-calendar.tsx
    analysis/
      spending-breakdown.tsx
      monthly-trends.tsx
      income-expenses-chart.tsx
    debts/
      debt-list.tsx
      debt-form.tsx
      payoff-simulator.tsx
    layout/
      nav.tsx
      gradient-background.tsx
  app/
    page.tsx          (dashboard - redesigned)
    transactions/
      page.tsx        (enhanced with filters)
    analysis/
      page.tsx        (new spending analysis)
    debts/
      page.tsx        (new debt management)
```

## Implementation Phases

### Phase 1: Foundation (deps + design system + layout)
- Install shadcn/ui, recharts, lucide-react
- Set up shadcn components (button, card, progress, tabs, badge, dialog)
- Create glassmorphism base styles (gradient background, frosted card)
- Redesign nav + layout with gradient mesh

### Phase 2: Dashboard Redesign
- Health score gauge component + API
- 4 metric cards row
- Debt roadmap component + API (with strategy toggle)
- Cashflow chart (Recharts bar chart)
- Payment calendar mini-view

### Phase 3: Spending Analysis Page
- Spending breakdown with donut chart
- Monthly trends with stacked area chart
- Anomaly detection and highlighting

### Phase 4: Debt Management Page
- Full debt list with actions
- Add/edit debt dialog
- Record payment flow
- Payoff simulator

### Phase 5: Polish
- Transactions page filters + pagination
- Responsive layout
- Loading states + error boundaries
- Animation transitions

## Scope Boundaries

- **In scope**: Dashboard redesign, debt roadmap, spending analysis, health score, payment calendar, glassmorphism UI
- **Out of scope**: Mobile app, PWA, multi-user, data export, AI insights, push notifications, bank API integration
