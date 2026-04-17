# Frank Finance Dashboard Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform Frank Finance from a basic text-only dashboard to a glassmorphism-styled financial management hub with debt roadmap, health score, spending analysis, and payment calendar.

**Architecture:** Server Components fetch data from existing REST APIs. Client Components handle charts, interactive filters, and strategy toggles. New insight functions extend `src/lib/insights.ts`. New API routes expose them. shadcn/ui provides base components; Recharts provides charts.

**Tech Stack:** Next.js 16 + React 19 + Tailwind CSS v4 + shadcn/ui + Recharts + Lucide React + Drizzle ORM + better-sqlite3

**Spec:** `docs/superpowers/specs/2026-04-18-finance-dashboard-upgrade-design.md`

---

## File Map

### New Files

| File | Responsibility |
|------|---------------|
| `src/components/ui/button.tsx` | shadcn Button primitive |
| `src/components/ui/card.tsx` | shadcn Card with glassmorphism variant |
| `src/components/ui/progress.tsx` | shadcn Progress bar |
| `src/components/ui/tabs.tsx` | shadcn Tabs |
| `src/components/ui/badge.tsx` | shadcn Badge |
| `src/components/ui/dialog.tsx` | shadcn Dialog modal |
| `src/components/ui/input.tsx` | shadcn Input |
| `src/components/ui/label.tsx` | shadcn Label |
| `src/components/ui/select.tsx` | shadcn Select |
| `src/components/dashboard/health-score.tsx` | Circular gauge health score (client) |
| `src/components/dashboard/metric-card.tsx` | Reusable glassmorphism metric card |
| `src/components/dashboard/debt-roadmap.tsx` | Debt payoff roadmap with strategy toggle (client) |
| `src/components/dashboard/cashflow-chart.tsx` | Recharts bar chart for cashflow (client) |
| `src/components/dashboard/payment-calendar.tsx` | Mini payment calendar (client) |
| `src/components/dashboard/debt-progress.tsx` | Single debt progress bar (client) |
| `src/components/analysis/spending-breakdown.tsx` | Donut chart + ranked list (client) |
| `src/components/analysis/monthly-trends.tsx` | Stacked area chart with anomaly badges (client) |
| `src/components/analysis/income-expenses-chart.tsx` | Monthly bar comparison (client) |
| `src/components/debts/debt-list.tsx` | Full debt management list (client) |
| `src/components/debts/debt-form.tsx` | Add/edit debt dialog form (client) |
| `src/components/debts/record-payment.tsx` | Record payment dialog (client) |
| `src/components/debts/payoff-simulator.tsx` | Extra payment simulator (client) |
| `src/components/layout/nav.tsx` | Navigation with all page links |
| `src/app/analysis/page.tsx` | Spending analysis page |
| `src/app/debts/page.tsx` | Debt management page |
| `src/app/api/insights/health-score/route.ts` | Health score API endpoint |
| `src/app/api/insights/debt-roadmap/route.ts` | Debt roadmap API endpoint |
| `src/app/api/insights/payment-calendar/route.ts` | Payment calendar API endpoint |
| `tests/insights-extended.test.ts` | Tests for new insight functions |

### Modified Files

| File | Changes |
|------|---------|
| `src/app/globals.css` | Add glassmorphism CSS variables, gradient mesh backgrounds |
| `src/app/layout.tsx` | Update nav links (add 分析, 债务), gradient background, wider max-width |
| `src/app/page.tsx` | Complete redesign with new components |
| `src/app/transactions/page.tsx` | Add filters, pagination |
| `src/lib/insights.ts` | Add getHealthScore, getDebtRoadmap, getPaymentCalendar |
| `src/app/api/insights/dashboard/route.ts` | Include health score + free cash in response |
| `package.json` | New deps: recharts, lucide-react, shadcn/ui deps |

---

## Phase 1: Foundation

### Task 1: Install Dependencies

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Install recharts and lucide-react**

```bash
cd /Users/allintech/Desktop/finance
npm install recharts lucide-react class-variance-authority clsx tailwind-merge
```

- [ ] **Step 2: Initialize shadcn/ui**

```bash
npx shadcn@latest init -d
```

Accept defaults. This creates `components.json` and sets up the `src/components/ui` path.

If the init asks about style, choose "default". If it asks about CSS variables, say yes. If it fails due to Tailwind v4, manually create `components.json`:

```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "default",
  "tailwind": {
    "config": "",
    "css": "src/app/globals.css",
    "baseColor": "zinc",
    "cssVariables": true
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils"
  }
}
```

And create `src/lib/utils.ts`:

```typescript
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

- [ ] **Step 3: Install required shadcn components**

```bash
npx shadcn@latest add button card progress tabs badge dialog input label select -y
```

- [ ] **Step 4: Verify installation**

```bash
ls src/components/ui/
```

Expected: `button.tsx card.tsx progress.tsx tabs.tsx badge.tsx dialog.tsx input.tsx label.tsx select.tsx`

- [ ] **Step 5: Run build to verify no errors**

```bash
npm run build 2>&1 | tail -5
```

Expected: Build succeeds.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add shadcn/ui, recharts, lucide-react dependencies"
```

---

### Task 2: Glassmorphism CSS + Updated Layout

**Files:**
- Modify: `src/app/globals.css`
- Create: `src/components/layout/nav.tsx`
- Modify: `src/app/layout.tsx`

- [ ] **Step 1: Update `src/app/globals.css`**

Replace the entire file with glassmorphism-aware styles. Keep all existing Tailwind v4 setup, add glass variables:

```css
@import "tailwindcss";

:root {
  --background: #050510;
  --foreground: #ededed;
  --card: rgba(255, 255, 255, 0.05);
  --card-border: rgba(255, 255, 255, 0.1);
  --card-hover: rgba(255, 255, 255, 0.08);
  --gradient-1: #6366f1;
  --gradient-2: #8b5cf6;
  --gradient-3: #06b6d4;
  --gradient-4: #10b981;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
}

body {
  background: var(--background);
  color: var(--foreground);
  font-family: Arial, Helvetica, sans-serif;
}

/* Glassmorphism card */
.glass-card {
  background: var(--card);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid var(--card-border);
  border-radius: 1rem;
  transition: background 0.2s ease, border-color 0.2s ease;
}

.glass-card:hover {
  background: var(--card-hover);
  border-color: rgba(255, 255, 255, 0.15);
}

/* Gradient mesh background for body */
.gradient-mesh {
  background:
    radial-gradient(ellipse at 20% 50%, rgba(99, 102, 241, 0.15) 0%, transparent 50%),
    radial-gradient(ellipse at 80% 20%, rgba(139, 92, 246, 0.1) 0%, transparent 50%),
    radial-gradient(ellipse at 50% 80%, rgba(6, 182, 212, 0.08) 0%, transparent 50%),
    var(--background);
}
```

- [ ] **Step 2: Create `src/components/layout/nav.tsx`**

```tsx
import Link from "next/link";

const navItems = [
  { href: "/", label: "首页" },
  { href: "/transactions", label: "交易" },
  { href: "/analysis", label: "分析" },
  { href: "/debts", label: "债务" },
];

export function Nav() {
  return (
    <nav className="border-b border-white/5 bg-black/20 backdrop-blur-xl sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          <div className="flex items-center gap-8">
            <Link
              href="/"
              className="text-lg font-bold text-white tracking-tight"
            >
              Frank Finance
            </Link>
            <div className="flex items-center gap-1 text-sm">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="px-3 py-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-all"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
```

- [ ] **Step 3: Update `src/app/layout.tsx`**

Replace entire file:

```tsx
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Nav } from "@/components/layout/nav";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Frank Finance",
  description: "Frank's Personal Finance Dashboard",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-CN"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col gradient-mesh text-zinc-100 font-sans">
        <Nav />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
      </body>
    </html>
  );
}
```

Key changes: Nav extracted to component, `gradient-mesh` class on body, `max-w-7xl` (wider), added nav links for 分析 and 债务.

- [ ] **Step 4: Verify build**

```bash
npm run build 2>&1 | tail -5
```

Expected: Build succeeds.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: glassmorphism CSS, gradient mesh, redesigned nav with all pages"
```

---

## Phase 2: Backend — New Insight Functions

### Task 3: Add `getHealthScore()` + Test

**Files:**
- Modify: `src/lib/insights.ts`
- Create: `tests/insights-extended.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/insights-extended.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { getHealthScore } from "../src/lib/insights";

describe("getHealthScore", () => {
  it("returns a score between 0 and 100", () => {
    const result = getHealthScore();
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result).toHaveProperty("debtRatio");
    expect(result).toHaveProperty("savingsRate");
    expect(result).toHaveProperty("cashRunway");
    expect(result).toHaveProperty("status");
    expect(["danger", "warning", "ok", "great"]).toContain(result.status);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/insights-extended.test.ts
```

Expected: FAIL — `getHealthScore` is not exported.

- [ ] **Step 3: Implement `getHealthScore`**

Add to the bottom of `src/lib/insights.ts`, before the helpers section:

```typescript
// ── Health Score ────────────────────────────────────────────────────────────

export interface HealthScoreResult {
  score: number;
  status: "danger" | "warning" | "ok" | "great";
  debtRatio: number;
  savingsRate: number;
  cashRunway: number;
  debtTrend: boolean;
}

export function getHealthScore(db: Db = defaultDb): HealthScoreResult {
  const nw = getNetWorth(db);
  const totalCash = nw.accounts.reduce((sum, a) => sum + Math.max(0, a.balance), 0);
  const totalDebt = nw.debts.reduce((sum, d) => sum + d.remaining, 0);

  // Monthly income from recurring salary events
  const salaryEvents = db
    .select()
    .from(recurring)
    .where(and(eq(recurring.isActive, true), eq(recurring.type, "salary")))
    .all();
  const monthlyIncome = salaryEvents.reduce((sum, e) => sum + Math.abs(e.amount), 0);

  // Monthly fixed expenses (recurring expenses + debt payments)
  const fixedExpenses = db
    .select()
    .from(recurring)
    .where(
      and(
        eq(recurring.isActive, true),
        sql`${recurring.type} IN ('rent', 'subscription', 'bill')`
      )
    )
    .all();
  const monthlyFixedExpenses = fixedExpenses.reduce(
    (sum, e) => sum + Math.abs(e.amount),
    0
  );
  const allDebts = db
    .select()
    .from(debts)
    .where(eq(debts.isActive, true))
    .all();
  const monthlyDebtPayments = allDebts.reduce(
    (sum, d) => sum + d.monthlyPayment,
    0
  );
  const totalMonthlyExpenses = monthlyFixedExpenses + monthlyDebtPayments;

  // Metric 1: Debt-to-income ratio (annual) — weight 40%
  const annualIncome = monthlyIncome * 12;
  const debtToIncomeRatio = annualIncome > 0 ? totalDebt / annualIncome : 99;
  let debtScore: number;
  if (debtToIncomeRatio < 0.3) debtScore = 100;
  else if (debtToIncomeRatio < 0.5) debtScore = 75;
  else if (debtToIncomeRatio < 0.8) debtScore = 50;
  else debtScore = 15;

  // Metric 2: Savings rate — weight 30%
  const monthlySavings = monthlyIncome - totalMonthlyExpenses;
  const savingsRate = monthlyIncome > 0 ? monthlySavings / monthlyIncome : 0;
  let savingsScore: number;
  if (savingsRate > 0.2) savingsScore = 100;
  else if (savingsRate > 0.1) savingsScore = 75;
  else if (savingsRate > 0) savingsScore = 50;
  else savingsScore = 15;

  // Metric 3: Cash runway (months) — weight 20%
  const cashRunway =
    totalMonthlyExpenses > 0 ? totalCash / totalMonthlyExpenses : 0;
  let runwayScore: number;
  if (cashRunway > 3) runwayScore = 100;
  else if (cashRunway > 1) runwayScore = 75;
  else if (cashRunway > 0.5) runwayScore = 40;
  else runwayScore = 15;

  // Metric 4: Debt trend — weight 10%
  // Check if total debt has decreased in recent months
  // Simple heuristic: if monthly payments > 0 for active debts, trend is positive
  const debtTrend = monthlyDebtPayments > 0;
  const trendScore = debtTrend ? 80 : 30;

  // Weighted score
  const score = Math.round(
    debtScore * 0.4 +
      savingsScore * 0.3 +
      runwayScore * 0.2 +
      trendScore * 0.1
  );

  let status: HealthScoreResult["status"];
  if (score >= 80) status = "great";
  else if (score >= 60) status = "ok";
  else if (score >= 40) status = "warning";
  else status = "danger";

  return {
    score,
    status,
    debtRatio: debtToIncomeRatio,
    savingsRate,
    cashRunway,
    debtTrend,
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/insights-extended.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/insights.ts tests/insights-extended.test.ts
git commit -m "feat: add getHealthScore insight function with tests"
```

---

### Task 4: Add `getDebtRoadmap()` + Test

**Files:**
- Modify: `src/lib/insights.ts`
- Modify: `tests/insights-extended.test.ts`

- [ ] **Step 1: Write the failing test**

Add to `tests/insights-extended.test.ts`:

```typescript
import { getDebtRoadmap } from "../src/lib/insights";

describe("getDebtRoadmap", () => {
  it("returns roadmap with avalanche strategy (highest interest first)", () => {
    const result = getDebtRoadmap("avalanche");
    expect(result).toHaveProperty("debts");
    expect(result).toHaveProperty("totalRemaining");
    expect(result).toHaveProperty("freedomDate");
    expect(result).toHaveProperty("totalRepaid");
    expect(Array.isArray(result.debts)).toBe(true);
    // Avalanche: sorted by interest rate descending
    for (let i = 1; i < result.debts.length; i++) {
      const prev = result.debts[i - 1].interestRate ?? 0;
      const curr = result.debts[i].interestRate ?? 0;
      expect(prev).toBeGreaterThanOrEqual(curr);
    }
  });

  it("returns roadmap with snowball strategy (smallest balance first)", () => {
    const result = getDebtRoadmap("snowball");
    expect(Array.isArray(result.debts)).toBe(true);
    for (let i = 1; i < result.debts.length; i++) {
      expect(result.debts[i - 1].remaining).toBeLessThanOrEqual(
        result.debts[i].remaining
      );
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/insights-extended.test.ts
```

Expected: FAIL — `getDebtRoadmap` is not exported.

- [ ] **Step 3: Implement `getDebtRoadmap`**

Add to `src/lib/insights.ts`:

```typescript
// ── Debt Roadmap ────────────────────────────────────────────────────────────

export interface DebtRoadmapEntry {
  id: number;
  name: string;
  type: string;
  totalAmount: number;
  remaining: number;
  interestRate: number | null;
  monthlyPayment: number;
  monthsLeft: number;
  payoffDate: string;
  progress: number; // 0-1, how much paid off
}

export interface DebtRoadmapResult {
  debts: DebtRoadmapEntry[];
  totalRemaining: number;
  totalOriginal: number;
  totalRepaid: number;
  totalMonthlyPayments: number;
  freedomDate: string;
}

export function getDebtRoadmap(
  strategy: "snowball" | "avalanche" = "avalanche",
  db: Db = defaultDb
): DebtRoadmapResult {
  const today = new Date();

  const allDebts = db
    .select()
    .from(debts)
    .where(eq(debts.isActive, true))
    .all();

  const debtEntries: DebtRoadmapEntry[] = allDebts.map((d) => {
    const monthsLeft = calcMonthsLeft(d.remaining, d.monthlyPayment, d.interestRate);
    const payoffDate = addMonths(today, monthsLeft);
    const progress = d.totalAmount > 0 ? 1 - d.remaining / d.totalAmount : 0;

    return {
      id: d.id,
      name: d.name,
      type: d.type,
      totalAmount: d.totalAmount,
      remaining: d.remaining,
      interestRate: d.interestRate,
      monthlyPayment: d.monthlyPayment,
      monthsLeft,
      payoffDate: payoffDate.toISOString().slice(0, 10),
      progress,
    };
  });

  // Sort by strategy
  if (strategy === "avalanche") {
    debtEntries.sort((a, b) => (b.interestRate ?? 0) - (a.interestRate ?? 0));
  } else {
    debtEntries.sort((a, b) => a.remaining - b.remaining);
  }

  const totalRemaining = debtEntries.reduce((s, d) => s + d.remaining, 0);
  const totalOriginal = debtEntries.reduce((s, d) => s + d.totalAmount, 0);
  const totalRepaid = totalOriginal - totalRemaining;
  const totalMonthlyPayments = debtEntries.reduce((s, d) => s + d.monthlyPayment, 0);

  const freedomDate =
    debtEntries.length > 0
      ? debtEntries.reduce(
          (max, d) => (d.payoffDate > max ? d.payoffDate : max),
          debtEntries[0].payoffDate
        )
      : today.toISOString().slice(0, 10);

  return {
    debts: debtEntries,
    totalRemaining,
    totalOriginal,
    totalRepaid,
    totalMonthlyPayments,
    freedomDate,
  };
}
```

- [ ] **Step 4: Run test**

```bash
npx vitest run tests/insights-extended.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/insights.ts tests/insights-extended.test.ts
git commit -m "feat: add getDebtRoadmap with snowball/avalanche strategies"
```

---

### Task 5: Add `getPaymentCalendar()` + Test

**Files:**
- Modify: `src/lib/insights.ts`
- Modify: `tests/insights-extended.test.ts`

- [ ] **Step 1: Write the failing test**

Add to `tests/insights-extended.test.ts`:

```typescript
import { getPaymentCalendar } from "../src/lib/insights";

describe("getPaymentCalendar", () => {
  it("returns calendar items for a given month", () => {
    const result = getPaymentCalendar("2026-04");
    expect(Array.isArray(result)).toBe(true);
    // Each item should have date and items
    for (const entry of result) {
      expect(entry).toHaveProperty("date");
      expect(entry).toHaveProperty("items");
      expect(entry.date.startsWith("2026-04")).toBe(true);
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/insights-extended.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implement `getPaymentCalendar`**

Add to `src/lib/insights.ts`:

```typescript
// ── Payment Calendar ────────────────────────────────────────────────────────

export interface CalendarPaymentItem {
  name: string;
  amount: number;
  type: "recurring" | "debt";
}

export interface CalendarDay {
  date: string;
  items: CalendarPaymentItem[];
}

export function getPaymentCalendar(
  month: string, // YYYY-MM format
  db: Db = defaultDb
): CalendarDay[] {
  const [year, mon] = month.split("-").map(Number);
  const daysInMonth = new Date(year, mon, 0).getDate();

  // Get all recurring events
  const activeRecurring = db
    .select()
    .from(recurring)
    .where(eq(recurring.isActive, true))
    .all();

  // Get all active debts with due days
  const activeDebts = db
    .select()
    .from(debts)
    .where(eq(debts.isActive, true))
    .all();

  const calendar: Map<string, CalendarPaymentItem[]> = new Map();

  // Initialize all days
  for (let d = 1; d <= daysInMonth; d++) {
    const date = `${month}-${String(d).padStart(2, "0")}`;
    calendar.set(date, []);
  }

  // Add recurring events
  for (const evt of activeRecurring) {
    if (evt.frequency === "monthly" && evt.monthlyDueDay !== null) {
      const dueDay = Math.min(evt.monthlyDueDay, daysInMonth);
      const date = `${month}-${String(dueDay).padStart(2, "0")}`;
      const items = calendar.get(date);
      if (items) {
        items.push({
          name: evt.description,
          amount: Math.abs(evt.amount),
          type: "recurring",
        });
      }
    }
  }

  // Add debt payments
  for (const debt of activeDebts) {
    if (debt.monthlyDueDay !== null && debt.monthlyPayment > 0) {
      const dueDay = Math.min(debt.monthlyDueDay, daysInMonth);
      const date = `${month}-${String(dueDay).padStart(2, "0")}`;
      const items = calendar.get(date);
      if (items) {
        items.push({
          name: debt.name,
          amount: debt.monthlyPayment,
          type: "debt",
        });
      }
    }
  }

  // Return only days with items
  const result: CalendarDay[] = [];
  for (const [date, items] of calendar) {
    if (items.length > 0) {
      result.push({ date, items });
    }
  }

  return result;
}
```

- [ ] **Step 4: Run test**

```bash
npx vitest run tests/insights-extended.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/insights.ts tests/insights-extended.test.ts
git commit -m "feat: add getPaymentCalendar insight function"
```

---

### Task 6: Create New API Routes

**Files:**
- Create: `src/app/api/insights/health-score/route.ts`
- Create: `src/app/api/insights/debt-roadmap/route.ts`
- Create: `src/app/api/insights/payment-calendar/route.ts`
- Modify: `src/app/api/insights/dashboard/route.ts`

- [ ] **Step 1: Create health-score route**

Create `src/app/api/insights/health-score/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { getHealthScore } from "@/lib/insights";

export async function GET() {
  try {
    const result = getHealthScore();
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to compute health score" },
      { status: 500 }
    );
  }
}
```

- [ ] **Step 2: Create debt-roadmap route**

Create `src/app/api/insights/debt-roadmap/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { getDebtRoadmap } from "@/lib/insights";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const strategy = (searchParams.get("strategy") as "snowball" | "avalanche") ?? "avalanche";
    const result = getDebtRoadmap(strategy);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to compute debt roadmap" },
      { status: 500 }
    );
  }
}
```

- [ ] **Step 3: Create payment-calendar route**

Create `src/app/api/insights/payment-calendar/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { getPaymentCalendar } from "@/lib/insights";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const now = new Date();
    const month =
      searchParams.get("month") ??
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const result = getPaymentCalendar(month);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to compute payment calendar" },
      { status: 500 }
    );
  }
}
```

- [ ] **Step 4: Update dashboard route to include health score and free cash**

Modify `src/app/api/insights/dashboard/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { getNetWorth, getDaysToPayday, getFreedomDay, getHealthScore } from "@/lib/insights";

export async function GET() {
  try {
    const [netWorth, daysToPayday, freedomDay, healthScore] = await Promise.all([
      Promise.resolve(getNetWorth()),
      Promise.resolve(getDaysToPayday()),
      Promise.resolve(getFreedomDay()),
      Promise.resolve(getHealthScore()),
    ]);

    return NextResponse.json({ netWorth, daysToPayday, freedomDay, healthScore });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to compute dashboard insights" },
      { status: 500 }
    );
  }
}
```

- [ ] **Step 5: Test all new endpoints**

```bash
# Start dev server if not running
cd /Users/allintech/Desktop/finance && npm run dev &
sleep 3

curl -s http://localhost:3000/api/insights/health-score | python3 -c "import sys,json; d=json.load(sys.stdin); print(f'Score: {d[\"score\"]} Status: {d[\"status\"]}')"
curl -s "http://localhost:3000/api/insights/debt-roadmap?strategy=avalanche" | python3 -c "import sys,json; d=json.load(sys.stdin); print(f'Debts: {len(d[\"debts\"])} Freedom: {d[\"freedomDate\"]}')"
curl -s "http://localhost:3000/api/insights/payment-calendar?month=2026-04" | python3 -c "import sys,json; d=json.load(sys.stdin); print(f'Payment days: {len(d)}')"
```

Expected: All return valid JSON.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add health-score, debt-roadmap, payment-calendar API routes"
```

---

## Phase 3: Dashboard Redesign

### Task 7: Reusable Metric Card Component

**Files:**
- Create: `src/components/dashboard/metric-card.tsx`

- [ ] **Step 1: Create glassmorphism metric card**

Create `src/components/dashboard/metric-card.tsx`:

```tsx
import { type ReactNode } from "react";

interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon?: ReactNode;
  trend?: { value: string; positive: boolean };
}

export function MetricCard({ title, value, subtitle, icon, trend }: MetricCardProps) {
  return (
    <div className="glass-card p-5">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-xs text-zinc-400 uppercase tracking-wider mb-1">{title}</p>
          <p className="text-2xl font-bold text-white">{value}</p>
          {subtitle && <p className="text-xs text-zinc-500 mt-1.5">{subtitle}</p>}
          {trend && (
            <p
              className={`text-xs mt-1.5 ${
                trend.positive ? "text-emerald-400" : "text-red-400"
              }`}
            >
              {trend.positive ? "+" : ""}{trend.value}
            </p>
          )}
        </div>
        {icon && (
          <div className="text-zinc-500 ml-3">{icon}</div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "feat: add MetricCard glassmorphism component"
```

---

### Task 8: Health Score Gauge Component

**Files:**
- Create: `src/components/dashboard/health-score.tsx`

- [ ] **Step 1: Create circular gauge component**

This is a client component using SVG for the gauge:

```tsx
"use client";

interface HealthScoreProps {
  score: number;
  status: "danger" | "warning" | "ok" | "great";
}

const statusLabels: Record<string, string> = {
  danger: "需要改善",
  warning: "需要关注",
  ok: "基本健康",
  great: "稳步改善中",
};

const statusColors: Record<string, string> = {
  danger: "#ef4444",
  warning: "#f59e0b",
  ok: "#3b82f6",
  great: "#10b981",
};

export function HealthScore({ score, status }: HealthScoreProps) {
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 100) * circumference;
  const color = statusColors[status];

  return (
    <div className="glass-card p-5 flex items-center gap-4">
      <div className="relative flex-shrink-0">
        <svg width="140" height="140" viewBox="0 0 140 140">
          {/* Background circle */}
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.05)"
            strokeWidth="10"
          />
          {/* Progress arc */}
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference - progress}
            transform="rotate(-90 70 70)"
            style={{ transition: "stroke-dashoffset 1s ease-out" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold text-white">{score}</span>
          <span className="text-[10px] text-zinc-400">/ 100</span>
        </div>
      </div>
      <div>
        <p className="text-xs text-zinc-400 uppercase tracking-wider mb-1">
          财务健康
        </p>
        <p className="text-sm font-medium" style={{ color }}>
          {statusLabels[status]}
        </p>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "feat: add HealthScore circular gauge component"
```

---

### Task 9: Debt Roadmap Component

**Files:**
- Create: `src/components/dashboard/debt-progress.tsx`
- Create: `src/components/dashboard/debt-roadmap.tsx`

- [ ] **Step 1: Create single debt progress bar**

Create `src/components/dashboard/debt-progress.tsx`:

```tsx
"use client";

interface DebtProgressProps {
  name: string;
  remaining: number;
  totalAmount: number;
  monthlyPayment: number;
  interestRate: number | null;
  monthsLeft: number;
  payoffDate: string;
}

function formatMoney(n: number): string {
  return "¥" + n.toLocaleString("zh-CN", { maximumFractionDigits: 0 });
}

function progressColor(interestRate: number | null): string {
  if (interestRate === null || interestRate === 0) return "bg-blue-500";
  if (interestRate >= 15) return "bg-red-500";
  if (interestRate >= 8) return "bg-amber-500";
  return "bg-emerald-500";
}

export function DebtProgress({
  name,
  remaining,
  totalAmount,
  monthlyPayment,
  interestRate,
  monthsLeft,
  payoffDate,
}: DebtProgressProps) {
  const progress = totalAmount > 0 ? ((totalAmount - remaining) / totalAmount) * 100 : 0;

  return (
    <div className="py-3">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-sm text-white font-medium">{name}</span>
        <span className="text-xs text-zinc-400">
          {formatMoney(remaining)} / {formatMoney(totalAmount)}
        </span>
      </div>
      <div className="h-2 bg-white/5 rounded-full overflow-hidden mb-1.5">
        <div
          className={`h-full rounded-full ${progressColor(interestRate)} transition-all`}
          style={{ width: `${Math.min(progress, 100)}%` }}
        />
      </div>
      <div className="flex items-center justify-between text-[11px] text-zinc-500">
        <span>月还 {formatMoney(monthlyPayment)}</span>
        <span>
          {monthsLeft >= 999
            ? "需设定还款计划"
            : `${monthsLeft}个月后还清 · ${payoffDate}`}
        </span>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create debt roadmap container**

Create `src/components/dashboard/debt-roadmap.tsx`:

```tsx
"use client";

import { useState } from "react";
import { DebtProgress } from "./debt-progress";

interface DebtEntry {
  id: number;
  name: string;
  type: string;
  totalAmount: number;
  remaining: number;
  interestRate: number | null;
  monthlyPayment: number;
  monthsLeft: number;
  payoffDate: string;
}

interface DebtRoadmapProps {
  initialData: {
    debts: DebtEntry[];
    totalRemaining: number;
    totalOriginal: number;
    totalRepaid: number;
    totalMonthlyPayments: number;
    freedomDate: string;
  };
}

function formatMoney(n: number): string {
  return "¥" + n.toLocaleString("zh-CN", { maximumFractionDigits: 0 });
}

export function DebtRoadmap({ initialData }: DebtRoadmapProps) {
  const [strategy, setStrategy] = useState<"avalanche" | "snowball">("avalanche");
  const [data, setData] = useState(initialData);

  const handleStrategyChange = async (s: "avalanche" | "snowball") => {
    setStrategy(s);
    const res = await fetch(`/api/insights/debt-roadmap?strategy=${s}`);
    const json = await res.json();
    setData(json);
  };

  const overallProgress =
    data.totalOriginal > 0
      ? ((data.totalRepaid) / data.totalOriginal) * 100
      : 0;

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold text-white">债务路线图</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            全部还清: {data.freedomDate} · 每月还款 {formatMoney(data.totalMonthlyPayments)}
          </p>
        </div>
        <div className="flex gap-1 bg-white/5 rounded-lg p-0.5">
          <button
            onClick={() => handleStrategyChange("avalanche")}
            className={`px-3 py-1 text-xs rounded-md transition-all ${
              strategy === "avalanche"
                ? "bg-white/10 text-white"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            雪崩法
          </button>
          <button
            onClick={() => handleStrategyChange("snowball")}
            className={`px-3 py-1 text-xs rounded-md transition-all ${
              strategy === "snowball"
                ? "bg-white/10 text-white"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            雪球法
          </button>
        </div>
      </div>

      {/* Overall progress */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-xs text-zinc-400 mb-1">
          <span>总进度</span>
          <span>{overallProgress.toFixed(1)}% 已还</span>
        </div>
        <div className="h-3 bg-white/5 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-500 transition-all"
            style={{ width: `${Math.min(overallProgress, 100)}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-zinc-500 mt-1">
          <span>已还 {formatMoney(data.totalRepaid)}</span>
          <span>剩余 {formatMoney(data.totalRemaining)}</span>
        </div>
      </div>

      {/* Individual debts */}
      <div className="divide-y divide-white/5">
        {data.debts.map((debt) => (
          <DebtProgress key={debt.id} {...debt} />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add DebtRoadmap and DebtProgress components with strategy toggle"
```

---

### Task 10: Cashflow Chart Component

**Files:**
- Create: `src/components/dashboard/cashflow-chart.tsx`

- [ ] **Step 1: Create cashflow chart**

```tsx
"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Line,
  ComposedChart,
} from "recharts";

interface CashflowMonth {
  month: string;
  income: number;
  expenses: number;
  projectedBalance: number;
}

interface CashflowChartProps {
  data: CashflowMonth[];
}

function formatMoney(n: number): string {
  if (Math.abs(n) >= 10000) return `¥${(n / 10000).toFixed(1)}万`;
  return `¥${n.toLocaleString("zh-CN", { maximumFractionDigits: 0 })}`;
}

export function CashflowChart({ data }: CashflowChartProps) {
  return (
    <div className="glass-card p-6">
      <h2 className="text-lg font-semibold text-white mb-4">现金流</h2>
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis
              dataKey="month"
              tick={{ fill: "#71717a", fontSize: 11 }}
              tickFormatter={(v: string) => v.slice(5)}
            />
            <YAxis
              tick={{ fill: "#71717a", fontSize: 11 }}
              tickFormatter={formatMoney}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "rgba(24,24,27,0.95)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: "8px",
                color: "#fff",
              }}
              formatter={(value: number, name: string) => [
                formatMoney(value),
                name === "income" ? "收入" : name === "expenses" ? "支出" : "余额",
              ]}
            />
            <Legend
              formatter={(value: string) =>
                value === "income"
                  ? "收入"
                  : value === "expenses"
                  ? "支出"
                  : "余额"
              }
            />
            <Bar dataKey="income" fill="#10b981" radius={[4, 4, 0, 0]} barSize={24} />
            <Bar dataKey="expenses" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={24} />
            <Line
              type="monotone"
              dataKey="projectedBalance"
              stroke="#8b5cf6"
              strokeWidth={2}
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "feat: add CashflowChart component with Recharts"
```

---

### Task 11: Payment Calendar Component

**Files:**
- Create: `src/components/dashboard/payment-calendar.tsx`

- [ ] **Step 1: Create payment calendar**

```tsx
"use client";

import { useEffect, useState } from "react";

interface CalendarPaymentItem {
  name: string;
  amount: number;
  type: "recurring" | "debt";
}

interface CalendarDay {
  date: string;
  items: CalendarPaymentItem[];
}

function formatMoney(n: number): string {
  return "¥" + n.toLocaleString("zh-CN", { maximumFractionDigits: 0 });
}

export function PaymentCalendar() {
  const [days, setDays] = useState<CalendarDay[]>([]);
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  useEffect(() => {
    fetch(`/api/insights/payment-calendar?month=${month}`)
      .then((r) => r.json())
      .then(setDays);
  }, [month]);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="glass-card p-6">
      <h2 className="text-lg font-semibold text-white mb-4">还款日历</h2>
      {days.length === 0 ? (
        <p className="text-sm text-zinc-500">本月暂无固定还款</p>
      ) : (
        <div className="space-y-2">
          {days.map((day) => {
            const isPast = day.date < today;
            const isUrgent = !isPast && day.date <= addDays(today, 3);
            const dotColor = isPast
              ? "bg-zinc-600"
              : isUrgent
              ? "bg-red-500"
              : "bg-emerald-500";

            return (
              <div key={day.date} className="flex gap-3 py-2">
                <div className="flex flex-col items-center">
                  <span className="text-lg font-bold text-white">
                    {parseInt(day.date.slice(8))}
                  </span>
                  <div className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                </div>
                <div className="flex-1 space-y-1">
                  {day.items.map((item, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className={isPast ? "text-zinc-500" : "text-zinc-300"}>
                        {item.name}
                      </span>
                      <span
                        className={`text-xs font-mono ${
                          isPast ? "text-zinc-600" : "text-zinc-400"
                        }`}
                      >
                        {formatMoney(item.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
```

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "feat: add PaymentCalendar component"
```

---

### Task 12: Wire Up Redesigned Dashboard

**Files:**
- Modify: `src/app/page.tsx`

- [ ] **Step 1: Replace entire dashboard page**

Replace `src/app/page.tsx` with:

```tsx
import Link from "next/link";
import { Wallet, Calendar, Banknote, TrendingUp } from "lucide-react";
import { MetricCard } from "@/components/dashboard/metric-card";
import { HealthScore } from "@/components/dashboard/health-score";
import { DebtRoadmap } from "@/components/dashboard/debt-roadmap";
import { CashflowChart } from "@/components/dashboard/cashflow-chart";
import { PaymentCalendar } from "@/components/dashboard/payment-calendar";

function formatMoney(amount: number): string {
  return "¥" + amount.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatMoneyShort(amount: number): string {
  if (Math.abs(amount) >= 10000) return `¥${(amount / 10000).toFixed(1)}万`;
  return "¥" + amount.toLocaleString("zh-CN", { maximumFractionDigits: 0 });
}

interface DashboardData {
  netWorth: {
    netWorth: number;
    virtualWealth: number;
    accounts: { id: number; name: string; type: string; balance: number }[];
    debts: { id: number; name: string; remaining: number }[];
  };
  daysToPayday: {
    daysToPayday: number;
    nextPayDate: string;
    remainingBalance: number;
    maxDailySpend: number;
  };
  freedomDay: {
    freedomDate: string;
    debts: { name: string; remaining: number; monthsLeft: number; payoffDate: string }[];
  };
  healthScore: {
    score: number;
    status: "danger" | "warning" | "ok" | "great";
    debtRatio: number;
    savingsRate: number;
    cashRunway: number;
  };
}

export default async function DashboardPage() {
  let data: DashboardData | null = null;
  let error: string | null = null;

  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const [dashboardRes, cashflowRes, roadmapRes] = await Promise.all([
      fetch(`${baseUrl}/api/insights/dashboard`, { cache: "no-store" }),
      fetch(`${baseUrl}/api/insights/cashflow?months=6`, { cache: "no-store" }),
      fetch(`${baseUrl}/api/insights/debt-roadmap?strategy=avalanche`, { cache: "no-store" }),
    ]);

    if (!dashboardRes.ok) throw new Error(`Dashboard API returned ${dashboardRes.status}`);
    data = await dashboardRes.json();
    const cashflow = await cashflowRes.json();
    const roadmap = await roadmapRes.json();

    return (
      <div className="space-y-6">
        {/* Row 1: Health Score + Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <HealthScore score={data.healthScore.score} status={data.healthScore.status} />
          <MetricCard
            title="净资产"
            value={formatMoneyShort(data.netWorth.netWorth)}
            subtitle={`${data.netWorth.accounts.length} 个账户 · ${data.netWorth.debts.length} 笔负债`}
            icon={<Wallet className="w-5 h-5" />}
          />
          <MetricCard
            title="距发薪日"
            value={`${data.daysToPayday.daysToPayday} 天`}
            subtitle={`每日可花 ${formatMoney(data.daysToPayday.maxDailySpend)}`}
            icon={<Calendar className="w-5 h-5" />}
          />
          <MetricCard
            title="本月可用"
            value={formatMoneyShort(data.daysToPayday.remainingBalance)}
            subtitle={`下次发薪 ${data.daysToPayday.nextPayDate}`}
            icon={<Banknote className="w-5 h-5" />}
          />
        </div>

        {/* Row 2: Debt Roadmap (full width) */}
        <DebtRoadmap initialData={roadmap} />

        {/* Row 3: Cashflow (2/3) + Payment Calendar (1/3) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <CashflowChart data={cashflow} />
          </div>
          <div>
            <PaymentCalendar />
          </div>
        </div>
      </div>
    );
  } catch (e) {
    error = e instanceof Error ? e.message : "Failed to load dashboard data";
  }

  if (error || !data) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <p className="text-red-400 text-lg mb-2">加载失败</p>
          <p className="text-zinc-500 text-sm">{error || "未知错误"}</p>
          <p className="text-zinc-600 text-xs mt-4">
            请确保数据库已初始化，且开发服务器正在运行
          </p>
        </div>
      </div>
    );
  }
}
```

- [ ] **Step 2: Verify dashboard loads**

```bash
npm run build 2>&1 | tail -10
```

Expected: Build succeeds. Visit `http://localhost:3000` to verify.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: redesign dashboard with health score, debt roadmap, cashflow chart"
```

---

## Phase 4: Analysis Page

### Task 13: Spending Breakdown Component

**Files:**
- Create: `src/components/analysis/spending-breakdown.tsx`

- [ ] **Step 1: Create spending breakdown with donut chart**

```tsx
"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

interface SpendingEntry {
  categoryId: number | null;
  categoryName: string;
  total: number;
  count: number;
}

interface SpendingBreakdownProps {
  data: SpendingEntry[];
}

const COLORS = [
  "#6366f1", "#8b5cf6", "#06b6d4", "#10b981", "#f59e0b",
  "#ef4444", "#ec4899", "#14b8a6", "#f97316", "#84cc16",
];

function formatMoney(n: number): string {
  return "¥" + n.toLocaleString("zh-CN", { maximumFractionDigits: 0 });
}

export function SpendingBreakdown({ data }: SpendingBreakdownProps) {
  const total = data.reduce((s, e) => s + e.total, 0);

  return (
    <div className="glass-card p-6">
      <h2 className="text-lg font-semibold text-white mb-4">消费分布</h2>
      {data.length === 0 ? (
        <p className="text-sm text-zinc-500">暂无消费数据</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="total"
                  nameKey="categoryName"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                >
                  {data.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(24,24,27,0.95)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: "8px",
                    color: "#fff",
                  }}
                  formatter={(value: number) => formatMoney(value)}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2">
            {data.map((entry, i) => (
              <div key={entry.categoryId ?? i} className="flex items-center gap-2 text-sm">
                <div
                  className="w-3 h-3 rounded-sm flex-shrink-0"
                  style={{ backgroundColor: COLORS[i % COLORS.length] }}
                />
                <span className="text-zinc-300 flex-1 truncate">{entry.categoryName}</span>
                <span className="text-zinc-400 font-mono text-xs">
                  {formatMoney(entry.total)}
                </span>
                <span className="text-zinc-500 text-xs w-10 text-right">
                  {total > 0 ? ((entry.total / total) * 100).toFixed(0) : 0}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "feat: add SpendingBreakdown donut chart component"
```

---

### Task 14: Monthly Trends + Income/Expenses Charts

**Files:**
- Create: `src/components/analysis/monthly-trends.tsx`
- Create: `src/components/analysis/income-expenses-chart.tsx`

- [ ] **Step 1: Create monthly trends area chart**

Create `src/components/analysis/monthly-trends.tsx`:

```tsx
"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface MonthlyTrendsProps {
  data: { month: string; income: number; expenses: number }[];
}

export function MonthlyTrends({ data }: MonthlyTrendsProps) {
  return (
    <div className="glass-card p-6">
      <h2 className="text-lg font-semibold text-white mb-4">月度趋势</h2>
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis
              dataKey="month"
              tick={{ fill: "#71717a", fontSize: 11 }}
              tickFormatter={(v: string) => v.slice(5)}
            />
            <YAxis
              tick={{ fill: "#71717a", fontSize: 11 }}
              tickFormatter={(v: number) => `¥${(v / 10000).toFixed(0)}万`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "rgba(24,24,27,0.95)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: "8px",
                color: "#fff",
              }}
              formatter={(value: number, name: string) => [
                `¥${value.toLocaleString("zh-CN", { maximumFractionDigits: 0 })}`,
                name === "income" ? "收入" : "支出",
              ]}
            />
            <Area
              type="monotone"
              dataKey="income"
              stackId="1"
              stroke="#10b981"
              fill="rgba(16,185,129,0.15)"
            />
            <Area
              type="monotone"
              dataKey="expenses"
              stackId="2"
              stroke="#ef4444"
              fill="rgba(239,68,68,0.15)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create income vs expenses bar chart**

Create `src/components/analysis/income-expenses-chart.tsx`:

```tsx
"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface IncomeExpensesProps {
  data: { month: string; income: number; expenses: number }[];
}

export function IncomeExpensesChart({ data }: IncomeExpensesProps) {
  const netData = data.map((d) => ({
    ...d,
    net: d.income - d.expenses,
  }));

  return (
    <div className="glass-card p-6">
      <h2 className="text-lg font-semibold text-white mb-4">收入 vs 支出</h2>
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={netData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis
              dataKey="month"
              tick={{ fill: "#71717a", fontSize: 11 }}
              tickFormatter={(v: string) => v.slice(5)}
            />
            <YAxis
              tick={{ fill: "#71717a", fontSize: 11 }}
              tickFormatter={(v: number) => `¥${(v / 10000).toFixed(1)}万`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "rgba(24,24,27,0.95)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: "8px",
                color: "#fff",
              }}
              formatter={(value: number, name: string) => [
                `¥${value.toLocaleString("zh-CN", { maximumFractionDigits: 0 })}`,
                name === "income" ? "收入" : name === "expenses" ? "支出" : "结余",
              ]}
            />
            <Bar dataKey="income" fill="#10b981" radius={[4, 4, 0, 0]} barSize={20} />
            <Bar dataKey="expenses" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={20} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add MonthlyTrends and IncomeExpenses chart components"
```

---

### Task 15: Wire Up Analysis Page

**Files:**
- Create: `src/app/analysis/page.tsx`

- [ ] **Step 1: Create analysis page**

Create `src/app/analysis/page.tsx`:

```tsx
import { SpendingBreakdown } from "@/components/analysis/spending-breakdown";
import { MonthlyTrends } from "@/components/analysis/monthly-trends";
import { IncomeExpensesChart } from "@/components/analysis/income-expenses-chart";

function getDateRange(months: number) {
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth() - months, 1);
  return {
    from: from.toISOString().slice(0, 10),
    to: now.toISOString().slice(0, 10),
  };
}

export default async function AnalysisPage() {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

  const { from, to } = getDateRange(3);
  const [spendingRes, cashflowRes] = await Promise.all([
    fetch(`${baseUrl}/api/insights/spending?from=${from}&to=${to}`, { cache: "no-store" }),
    fetch(`${baseUrl}/api/insights/cashflow?months=6`, { cache: "no-store" }),
  ]);

  const spending = await spendingRes.json();
  const cashflow = await cashflowRes.json();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">消费分析</h1>

      <SpendingBreakdown data={spending} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <MonthlyTrends data={cashflow} />
        <IncomeExpensesChart data={cashflow} />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify build**

```bash
npm run build 2>&1 | tail -5
```

Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add spending analysis page with charts"
```

---

## Phase 5: Debt Management Page

### Task 16: Debt List + Form Components

**Files:**
- Create: `src/components/debts/debt-list.tsx`
- Create: `src/components/debts/debt-form.tsx`
- Create: `src/components/debts/record-payment.tsx`
- Create: `src/app/debts/page.tsx`

- [ ] **Step 1: Create debt form dialog**

Create `src/components/debts/debt-form.tsx`:

```tsx
"use client";

import { useState } from "react";

interface DebtFormProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  initial?: {
    id?: number;
    name: string;
    type: string;
    totalAmount: number;
    remaining: number;
    interestRate: number | null;
    monthlyPayment: number;
    monthlyDueDay: number | null;
    startDate: string;
    notes: string | null;
  } | null;
}

const debtTypes = [
  { value: "personal", label: "民间借贷" },
  { value: "credit_card", label: "信用卡" },
  { value: "loan", label: "贷款" },
  { value: "installment", label: "分期" },
];

export function DebtForm({ open, onClose, onSaved, initial }: DebtFormProps) {
  const isEdit = !!initial?.id;
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    type: initial?.type ?? "personal",
    totalAmount: initial?.totalAmount?.toString() ?? "",
    remaining: initial?.remaining?.toString() ?? "",
    interestRate: initial?.interestRate?.toString() ?? "",
    monthlyPayment: initial?.monthlyPayment?.toString() ?? "",
    monthlyDueDay: initial?.monthlyDueDay?.toString() ?? "",
    startDate: initial?.startDate ?? new Date().toISOString().slice(0, 10),
    notes: initial?.notes ?? "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      type: form.type,
      totalAmount: Number(form.totalAmount),
      remaining: Number(form.remaining),
      interestRate: form.interestRate ? Number(form.interestRate) : null,
      monthlyPayment: Number(form.monthlyPayment),
      monthlyDueDay: form.monthlyDueDay ? Number(form.monthlyDueDay) : null,
      startDate: form.startDate,
      notes: form.notes || null,
    };

    if (isEdit) {
      await fetch(`/api/debts/${initial!.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } else {
      await fetch("/api/debts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
    onSaved();
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="glass-card p-6 w-full max-w-md mx-4">
        <h3 className="text-lg font-semibold text-white mb-4">
          {isEdit ? "编辑债务" : "添加债务"}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-violet-500"
            placeholder="名称"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <select
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
          >
            {debtTypes.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input
              className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-violet-500"
              placeholder="总额"
              type="number"
              value={form.totalAmount}
              onChange={(e) => setForm({ ...form, totalAmount: e.target.value })}
              required
            />
            <input
              className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-violet-500"
              placeholder="剩余"
              type="number"
              value={form.remaining}
              onChange={(e) => setForm({ ...form, remaining: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-violet-500"
              placeholder="月还金额"
              type="number"
              value={form.monthlyPayment}
              onChange={(e) => setForm({ ...form, monthlyPayment: e.target.value })}
              required
            />
            <input
              className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-violet-500"
              placeholder="年利率 %"
              type="number"
              value={form.interestRate}
              onChange={(e) => setForm({ ...form, interestRate: e.target.value })}
            />
          </div>
          <input
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-violet-500"
            type="date"
            value={form.startDate}
            onChange={(e) => setForm({ ...form, startDate: e.target.value })}
          />
          <textarea
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-violet-500 resize-none"
            placeholder="备注"
            rows={2}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 text-sm text-zinc-400 hover:text-white transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 text-sm bg-violet-600 hover:bg-violet-500 text-white rounded-lg transition-colors"
            >
              {isEdit ? "保存" : "添加"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create record payment dialog**

Create `src/components/debts/record-payment.tsx`:

```tsx
"use client";

import { useState } from "react";

interface RecordPaymentProps {
  debt: { id: number; name: string; remaining: number };
  open: boolean;
  onClose: () => void;
  onRecorded: () => void;
}

export function RecordPayment({ debt, open, onClose, onRecorded }: RecordPaymentProps) {
  const [amount, setAmount] = useState("");

  const handleRecord = async () => {
    const paymentAmount = Number(amount);
    if (paymentAmount <= 0) return;

    const newRemaining = Math.max(0, debt.remaining - paymentAmount);
    await fetch(`/api/debts/${debt.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ remaining: newRemaining }),
    });
    onRecorded();
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="glass-card p-6 w-full max-w-sm mx-4">
        <h3 className="text-lg font-semibold text-white mb-2">记录还款</h3>
        <p className="text-sm text-zinc-400 mb-4">{debt.name} · 剩余 ¥{debt.remaining.toLocaleString()}</p>
        <input
          className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-violet-500 mb-4"
          placeholder="还款金额"
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          autoFocus
        />
        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 text-sm text-zinc-400 hover:text-white transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleRecord}
            className="flex-1 px-4 py-2 text-sm bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors"
          >
            确认还款
          </button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create debt list component**

Create `src/components/debts/debt-list.tsx`:

```tsx
"use client";

import { useState, useEffect } from "react";
import { DebtForm } from "./debt-form";
import { RecordPayment } from "./record-payment";

interface Debt {
  id: number;
  name: string;
  type: string;
  totalAmount: number;
  remaining: number;
  interestRate: number | null;
  monthlyPayment: number;
  startDate: string;
  notes: string | null;
}

const typeLabels: Record<string, string> = {
  personal: "民间",
  credit_card: "信用卡",
  loan: "贷款",
  installment: "分期",
};

function formatMoney(n: number): string {
  return "¥" + n.toLocaleString("zh-CN", { maximumFractionDigits: 0 });
}

export function DebtList() {
  const [debts, setDebts] = useState<Debt[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editDebt, setEditDebt] = useState<Debt | null>(null);
  const [paymentDebt, setPaymentDebt] = useState<Debt | null>(null);

  const loadDebts = async () => {
    const res = await fetch("/api/debts");
    setDebts(await res.json());
  };

  useEffect(() => { loadDebts(); }, []);

  const totalRemaining = debts.reduce((s, d) => s + d.remaining, 0);
  const totalMonthly = debts.reduce((s, d) => s + d.monthlyPayment, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">债务管理</h1>
          <p className="text-sm text-zinc-400 mt-1">
            总欠 {formatMoney(totalRemaining)} · 月还 {formatMoney(totalMonthly)}
          </p>
        </div>
        <button
          onClick={() => { setEditDebt(null); setFormOpen(true); }}
          className="px-4 py-2 text-sm bg-violet-600 hover:bg-violet-500 text-white rounded-lg transition-colors"
        >
          添加债务
        </button>
      </div>

      <div className="divide-y divide-white/5">
        {debts.map((debt) => {
          const progress = debt.totalAmount > 0
            ? ((debt.totalAmount - debt.remaining) / debt.totalAmount) * 100
            : 0;

          return (
            <div key={debt.id} className="glass-card p-4 mb-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-white">{debt.name}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-zinc-400">
                    {typeLabels[debt.type] ?? debt.type}
                  </span>
                  {debt.interestRate !== null && debt.interestRate > 0 && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/10 text-red-400">
                      {debt.interestRate}% 年息
                    </span>
                  )}
                </div>
                <span className="text-sm font-mono text-zinc-300">
                  {formatMoney(debt.remaining)}
                </span>
              </div>
              <div className="h-1.5 bg-white/5 rounded-full overflow-hidden mb-2">
                <div
                  className="h-full rounded-full bg-violet-500 transition-all"
                  style={{ width: `${Math.min(progress, 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-zinc-500">
                <span>月还 {formatMoney(debt.monthlyPayment)}</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPaymentDebt(debt)}
                    className="text-emerald-400 hover:text-emerald-300"
                  >
                    还款
                  </button>
                  <button
                    onClick={() => { setEditDebt(debt); setFormOpen(true); }}
                    className="text-zinc-400 hover:text-white"
                  >
                    编辑
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <DebtForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={loadDebts}
        initial={editDebt}
      />
      {paymentDebt && (
        <RecordPayment
          debt={paymentDebt}
          open={!!paymentDebt}
          onClose={() => setPaymentDebt(null)}
          onRecorded={loadDebts}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 4: Create debts page**

Create `src/app/debts/page.tsx`:

```tsx
import { DebtList } from "@/components/debts/debt-list";

export default function DebtsPage() {
  return <DebtList />;
}
```

- [ ] **Step 5: Verify build**

```bash
npm run build 2>&1 | tail -5
```

Expected: Build succeeds.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add debt management page with list, form, and payment recording"
```

---

## Phase 6: Polish Transactions Page

### Task 17: Enhance Transactions Page

**Files:**
- Modify: `src/app/transactions/page.tsx`

- [ ] **Step 1: Add pagination to transactions page**

Replace `src/app/transactions/page.tsx`. This stays a server component with query params for pagination. Since this is Next.js 16 App Router, we use `searchParams` prop:

```tsx
import Link from "next/link";

interface Transaction {
  id: number;
  accountId: number;
  categoryId: number | null;
  amount: number;
  type: "income" | "expense" | "transfer";
  description: string | null;
  payee: string | null;
  date: string;
  source: string;
}

function formatMoney(amount: number): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amount >= 0 ? `+¥${formatted}` : `-¥${formatted}`;
}

const PAGE_SIZE = 50;

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await searchParams;
  const page = Number(params.page ?? "1");

  let transactions: Transaction[] = [];
  let error: string | null = null;

  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/transactions`, {
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`API returned ${res.status}`);
    const data = await res.json();
    transactions = Array.isArray(data) ? data : data.transactions ?? [];
  } catch (e) {
    error = e instanceof Error ? e.message : "Failed to load transactions";
  }

  const totalPages = Math.ceil(transactions.length / PAGE_SIZE);
  const displayed = transactions.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">交易记录</h1>
        <span className="text-sm text-zinc-500">
          共 {transactions.length} 条
        </span>
      </div>

      {error && (
        <div className="glass-card p-6 text-center border-red-500/20">
          <p className="text-red-400">{error}</p>
        </div>
      )}

      {!error && displayed.length > 0 && (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5 text-left">
                  <th className="px-4 py-3 text-zinc-400 font-medium">日期</th>
                  <th className="px-4 py-3 text-zinc-400 font-medium">描述</th>
                  <th className="px-4 py-3 text-zinc-400 font-medium">收款方</th>
                  <th className="px-4 py-3 text-zinc-400 font-medium text-right">金额</th>
                </tr>
              </thead>
              <tbody>
                {displayed.map((tx) => (
                  <tr
                    key={tx.id}
                    className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors"
                  >
                    <td className="px-4 py-3 text-zinc-300 font-mono text-xs whitespace-nowrap">
                      {tx.date}
                    </td>
                    <td className="px-4 py-3 text-zinc-200 max-w-[200px] truncate">
                      {tx.description || "-"}
                    </td>
                    <td className="px-4 py-3 text-zinc-400 max-w-[150px] truncate">
                      {tx.payee || "-"}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono whitespace-nowrap ${
                        tx.amount >= 0 ? "text-emerald-400" : "text-red-400"
                      }`}
                    >
                      {formatMoney(tx.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-white/5 flex items-center justify-center gap-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Link
                  key={p}
                  href={`/transactions?page=${p}`}
                  className={`px-3 py-1 text-sm rounded-lg transition-colors ${
                    p === page
                      ? "bg-white/10 text-white"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {p}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify build**

```bash
npm run build 2>&1 | tail -5
```

Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: enhance transactions page with glassmorphism and pagination"
```

---

## Task Summary

| # | Task | Files | Depends On |
|---|------|-------|------------|
| 1 | Install Dependencies | package.json | - |
| 2 | Glassmorphism CSS + Layout | globals.css, layout, nav | 1 |
| 3 | getHealthScore + Test | insights.ts, test | - |
| 4 | getDebtRoadmap + Test | insights.ts, test | 3 |
| 5 | getPaymentCalendar + Test | insights.ts, test | 4 |
| 6 | New API Routes | 3 route files | 3,4,5 |
| 7 | MetricCard Component | metric-card.tsx | 2 |
| 8 | HealthScore Gauge | health-score.tsx | 2 |
| 9 | DebtRoadmap Components | debt-progress, debt-roadmap | 2 |
| 10 | CashflowChart | cashflow-chart.tsx | 1 |
| 11 | PaymentCalendar | payment-calendar.tsx | 2 |
| 12 | Dashboard Page Wireup | page.tsx | 6,7,8,9,10,11 |
| 13 | SpendingBreakdown | spending-breakdown.tsx | 1 |
| 14 | Trends + Inc/Exp Charts | monthly-trends, income-expenses | 1 |
| 15 | Analysis Page Wireup | analysis/page.tsx | 13,14 |
| 16 | Debt Management Page | debt-list, debt-form, record-payment, debts/page | 2 |
| 17 | Transactions Enhancement | transactions/page.tsx | 2 |

Tasks 1-5 are independent of each other (foundation can run in parallel with backend). Tasks 6-11 depend on foundation being done. Task 12 depends on all dashboard components. Tasks 13-14 can run in parallel with 12.
