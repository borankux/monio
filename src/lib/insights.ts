import { eq, and, gte, lte, sql } from "drizzle-orm";
import { db as defaultDb } from "@/db";
import { accounts, transactions, categories, recurring, debts } from "@/db/schema";

type Db = typeof defaultDb;

// ── Net Worth ──────────────────────────────────────────────────────────────

export interface NetWorthResult {
  netWorth: number;
  virtualWealth: number;
  accounts: { id: number; name: string; type: string; balance: number }[];
  debts: { id: number; name: string; remaining: number }[];
}

export function getNetWorth(db: Db = defaultDb): NetWorthResult {
  const allAccounts = db
    .select()
    .from(accounts)
    .where(eq(accounts.isActive, true))
    .all();

  const allDebts = db
    .select()
    .from(debts)
    .where(eq(debts.isActive, true))
    .all();

  const accountBalances = allAccounts.reduce((sum, a) => sum + a.balance, 0);
  const debtRemaining = allDebts.reduce((sum, d) => sum + d.remaining, 0);
  const netWorth = accountBalances - debtRemaining;

  // Available credit on credit cards where balance >= 0
  let availableCredit = 0;
  for (const a of allAccounts) {
    if (a.type === "credit_card" && a.creditLimit !== null && a.balance >= 0) {
      availableCredit += a.creditLimit - a.balance;
    }
  }

  const virtualWealth = netWorth + availableCredit;

  return {
    netWorth,
    virtualWealth,
    accounts: allAccounts.map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      balance: a.balance,
    })),
    debts: allDebts.map((d) => ({
      id: d.id,
      name: d.name,
      remaining: d.remaining,
    })),
  };
}

// ── Days To Payday ─────────────────────────────────────────────────────────

export interface DaysToPaydayResult {
  daysToPayday: number;
  nextPayDate: string;
  remainingBalance: number;
  maxDailySpend: number;
}

export function getDaysToPayday(db: Db = defaultDb): DaysToPaydayResult {
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);

  // Find active salary recurring events
  const salaryEvents = db
    .select()
    .from(recurring)
    .where(and(eq(recurring.isActive, true), eq(recurring.type, "salary")))
    .all();

  // Find the next salary date from all salary events
  let nextPayDate: Date | null = null;

  for (const evt of salaryEvents) {
    let candidate: Date | null = null;

    if (evt.frequency === "monthly" && evt.monthlyDueDay !== null) {
      candidate = getNextDayOfMonth(today, evt.monthlyDueDay);
    } else {
      // Use nextDate field directly
      const nd = new Date(evt.nextDate + "T00:00:00");
      if (nd >= today) {
        candidate = nd;
      }
    }

    if (candidate && (nextPayDate === null || candidate < nextPayDate)) {
      nextPayDate = candidate;
    }
  }

  // Default to 30 days from now if no salary found
  if (!nextPayDate) {
    nextPayDate = new Date(today);
    nextPayDate.setDate(nextPayDate.getDate() + 30);
  }

  const diffMs = nextPayDate.getTime() - today.getTime();
  const daysToPayday = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  const nextPayDateStr = nextPayDate.toISOString().slice(0, 10);

  // Sum account balances (positive only, as available cash)
  const allAccounts = db
    .select()
    .from(accounts)
    .where(eq(accounts.isActive, true))
    .all();

  const accountBalance = allAccounts.reduce((sum, a) => {
    // For credit cards, balance is what you owe (positive), so subtract it
    if (a.type === "credit_card") return sum - a.balance;
    return sum + a.balance;
  }, 0);

  // Sum fixed expenses (rent, subscriptions, bills) due between now and payday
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

  let fixedExpenseTotal = 0;
  for (const exp of fixedExpenses) {
    // Check if this expense falls between today and nextPayDate
    if (exp.frequency === "monthly" && exp.monthlyDueDay !== null) {
      const dueDate = getNextDayOfMonth(today, exp.monthlyDueDay);
      if (dueDate <= nextPayDate!) {
        fixedExpenseTotal += Math.abs(exp.amount);
      }
    } else {
      // Use nextDate
      const nd = new Date(exp.nextDate + "T00:00:00");
      if (nd >= today && nd <= nextPayDate!) {
        fixedExpenseTotal += Math.abs(exp.amount);
      }
    }
  }

  // Also add debt payments due before payday
  const allDebts = db
    .select()
    .from(debts)
    .where(eq(debts.isActive, true))
    .all();

  for (const debt of allDebts) {
    if (debt.monthlyDueDay !== null) {
      const dueDate = getNextDayOfMonth(today, debt.monthlyDueDay);
      if (dueDate <= nextPayDate!) {
        fixedExpenseTotal += debt.monthlyPayment;
      }
    }
  }

  const remainingBalance = accountBalance - fixedExpenseTotal;
  const maxDailySpend = daysToPayday > 0 ? remainingBalance / daysToPayday : 0;

  return {
    daysToPayday,
    nextPayDate: nextPayDateStr,
    remainingBalance,
    maxDailySpend,
  };
}

// ── Freedom Day ────────────────────────────────────────────────────────────

export interface DebtPayoff {
  name: string;
  remaining: number;
  monthsLeft: number;
  payoffDate: string;
}

export interface FreedomDayResult {
  freedomDate: string;
  debts: DebtPayoff[];
}

export function getFreedomDay(db: Db = defaultDb): FreedomDayResult {
  const today = new Date();

  const allDebts = db
    .select()
    .from(debts)
    .where(eq(debts.isActive, true))
    .all();

  const debtPayoffs: DebtPayoff[] = [];

  for (const debt of allDebts) {
    const monthsLeft = calcMonthsLeft(debt.remaining, debt.monthlyPayment, debt.interestRate);
    const payoffDate = addMonths(today, monthsLeft);

    debtPayoffs.push({
      name: debt.name,
      remaining: debt.remaining,
      monthsLeft,
      payoffDate: payoffDate.toISOString().slice(0, 10),
    });
  }

  // Freedom day = the latest payoff date (when ALL debts are gone)
  let freedomDate = today.toISOString().slice(0, 10);
  if (debtPayoffs.length > 0) {
    freedomDate = debtPayoffs.reduce((latest, d) => {
      return d.payoffDate > latest ? d.payoffDate : latest;
    }, debtPayoffs[0].payoffDate);
  }

  return { freedomDate, debts: debtPayoffs };
}

function calcMonthsLeft(
  remaining: number,
  monthlyPayment: number,
  interestRate: number | null
): number {
  if (remaining <= 0) return 0;
  if (monthlyPayment <= 0) return 999; // sentinel: never pays off

  if (interestRate !== null && interestRate > 0) {
    // Amortization: monthly rate
    const monthlyRate = interestRate / 100 / 12;
    const monthlyInterest = remaining * monthlyRate;

    // If payment doesn't even cover interest, debt grows forever
    if (monthlyPayment <= monthlyInterest) return 999;

    // Standard amortization formula: n = -ln(1 - r*P/A) / ln(1+r)
    // where r = monthly rate, P = principal, A = payment
    const n = -Math.log(1 - (monthlyRate * remaining) / monthlyPayment) / Math.log(1 + monthlyRate);
    return Math.ceil(n);
  }

  // No interest: simple division
  return Math.ceil(remaining / monthlyPayment);
}

function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

// ── Spending Breakdown ─────────────────────────────────────────────────────

export interface SpendingEntry {
  categoryId: number | null;
  categoryName: string;
  total: number;
  count: number;
}

export function getSpendingBreakdown(
  dateFrom: string,
  dateTo: string,
  db: Db = defaultDb
): SpendingEntry[] {
  // Join transactions with categories to get category names
  const rows = db
    .select({
      categoryId: transactions.categoryId,
      categoryName: sql<string>`COALESCE(${categories.name}, 'Uncategorized')`,
      total: sql<number>`SUM(ABS(${transactions.amount}))`,
      count: sql<number>`COUNT(*)`,
    })
    .from(transactions)
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .where(
      and(
        eq(transactions.type, "expense"),
        gte(transactions.date, dateFrom),
        lte(transactions.date, dateTo)
      )
    )
    .groupBy(transactions.categoryId, categories.name)
    .all();

  return rows.map((r) => ({
    categoryId: r.categoryId,
    categoryName: r.categoryName,
    total: r.total,
    count: r.count,
  }));
}

// ── Cashflow Projection ────────────────────────────────────────────────────

export interface CashflowMonth {
  month: string;
  income: number;
  expenses: number;
  projectedBalance: number;
}

export function getCashflow(months: number, db: Db = defaultDb): CashflowMonth[] {
  const result: CashflowMonth[] = [];

  // Current balance
  const allAccounts = db
    .select()
    .from(accounts)
    .where(eq(accounts.isActive, true))
    .all();

  let runningBalance = allAccounts.reduce((sum, a) => sum + a.balance, 0);

  // Get active recurring events
  const activeRecurring = db
    .select()
    .from(recurring)
    .where(eq(recurring.isActive, true))
    .all();

  const now = new Date();

  for (let i = 0; i < months; i++) {
    const monthDate = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const monthLabel = monthDate.toISOString().slice(0, 7); // YYYY-MM

    let income = 0;
    let expenses = 0;

    for (const evt of activeRecurring) {
      const amount = Math.abs(evt.amount);

      if (evt.amount > 0) {
        // Positive amount = income
        income += amount;
      } else {
        // Negative amount = expense
        expenses += amount;
      }
    }

    runningBalance += income - expenses;

    result.push({
      month: monthLabel,
      income,
      expenses,
      projectedBalance: runningBalance,
    });
  }

  return result;
}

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

// ── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Given today and a day-of-month, find the next occurrence of that day.
 * If today IS that day, returns today (salary arrives today).
 */
function getNextDayOfMonth(today: Date, dueDay: number): Date {
  const year = today.getFullYear();
  const month = today.getMonth();

  // Try this month first
  let candidate = new Date(year, month, dueDay);
  candidate.setHours(0, 0, 0, 0);

  const todayStart = new Date(today);
  todayStart.setHours(0, 0, 0, 0);

  if (candidate < todayStart) {
    // Already passed this month, try next month
    candidate = new Date(year, month + 1, dueDay);
    candidate.setHours(0, 0, 0, 0);
  }

  return candidate;
}
