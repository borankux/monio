import { eq, and, gte, lte, sql } from "drizzle-orm";
import { db as defaultDb } from "@/db";
import { transactions } from "@/db/schema";

type Db = typeof defaultDb;

// ── Types ──────────────────────────────────────────────────────────────────

export interface Subscription {
  payee: string;
  avgAmount: number;
  lastAmount: number;
  frequency: "monthly" | "yearly" | "irregular";
  monthsActive: number;
  totalSpent: number;
  lastDate: string;
  category: string; // auto-detected category label
}

export interface FixedExpense {
  payee: string;
  avgMonthly: number;
  monthsActive: number;
  totalSpent: number;
  consistency: number; // 0-1, how consistent the amounts are
  lastDate: string;
}

export interface FrequentPayee {
  payee: string;
  count: number;
  totalSpent: number;
  avgAmount: number;
  firstDate: string;
  lastDate: string;
}

export interface RecurringInsightsResult {
  subscriptions: Subscription[];
  fixedExpenses: FixedExpense[];
  frequentPayees: FrequentPayee[];
  totalMonthlyFixed: number;
}

// ── Category Detection ─────────────────────────────────────────────────────

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  "AI/开发工具": [
    "智谱", "月之暗面", "生数", "火山引擎", "硅基流动", "稀宇",
    "LiblibAI", "Qoder", "OpenAI", "Anthropic", "飞书", "上海派博",
    "Cursor", "Stripe",
  ],
  "云服务": ["阿里云", "百度网讯", "云计算"],
  "视频/音乐": ["腾讯", "优酷", "哔哩哔哩", "迅雷"],
  "网盘/存储": ["夸克", "iCloud", "百度", "百度网盘"],
  "手机充值": ["手机充值", "联通", "电信", "移动"],
  "保险": ["保险", "国泰"],
  "Apple": ["App Store", "Apple Music", "iCloud"],
  "生活缴费": ["国网", "电力", "自来水", "燃气"],
};

function detectCategory(payee: string): string {
  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((kw) => payee.includes(kw))) return cat;
  }
  return "其他订阅";
}

// ── Main Analysis Function ─────────────────────────────────────────────────

export function getRecurringInsights(
  dateFrom: string = "",
  dateTo: string = "",
  db: Db = defaultDb
): RecurringInsightsResult {
  // Build conditions
  const conditions = [eq(transactions.type, "expense"), sql`${transactions.payee} IS NOT NULL`];
  if (dateFrom) conditions.push(gte(transactions.date, dateFrom));
  if (dateTo) conditions.push(lte(transactions.date, dateTo));

  // Get all expense transactions grouped by payee
  const rows = db
    .select({
      payee: transactions.payee,
      amount: transactions.amount,
      date: transactions.date,
    })
    .from(transactions)
    .where(and(...conditions))
    .orderBy(transactions.date)
    .all();

  // Group by payee
  const payeeMap = new Map<string, { amounts: number[]; dates: string[] }>();
  for (const row of rows) {
    if (!row.payee) continue;
    const entry = payeeMap.get(row.payee) || { amounts: [], dates: [] };
    entry.amounts.push(Math.abs(row.amount));
    entry.dates.push(row.date);
    payeeMap.set(row.payee, entry);
  }

  // ── Detect Subscriptions ───────────────────────────────────────────────
  // Criteria: same payee, appears in >= 3 different months, relatively consistent amounts
  const subscriptions: Subscription[] = [];

  for (const [payee, data] of payeeMap) {
    const months = new Set(data.dates.map((d) => d.slice(0, 7)));
    if (months.size < 3) continue;

    const avg = data.amounts.reduce((s, a) => s + a, 0) / data.amounts.length;
    if (avg < 5) continue; // Skip tiny amounts

    // Check consistency: coefficient of variation
    const variance = data.amounts.reduce((s, a) => s + (a - avg) ** 2, 0) / data.amounts.length;
    const stdDev = Math.sqrt(variance);
    const cv = avg > 0 ? stdDev / avg : 1;

    // Determine frequency
    const totalMonths = months.size;
    const dateRange = data.dates[data.dates.length - 1] && data.dates[0]
      ? (new Date(data.dates[data.dates.length - 1]).getTime() - new Date(data.dates[0]).getTime()) / (1000 * 60 * 60 * 24 * 30)
      : 1;
    const density = dateRange > 0 ? totalMonths / dateRange : 0;

    let frequency: "monthly" | "yearly" | "irregular";
    if (density >= 0.8 && cv < 0.3) frequency = "monthly";
    else if (totalMonths >= 3 && cv < 0.2) frequency = "monthly";
    else frequency = "irregular";

    // Only include if it looks like a subscription (consistent amount, regular)
    if (cv > 0.5 && density < 0.5) continue;

    subscriptions.push({
      payee,
      avgAmount: Math.round(avg * 100) / 100,
      lastAmount: data.amounts[data.amounts.length - 1],
      frequency,
      monthsActive: totalMonths,
      totalSpent: Math.round(data.amounts.reduce((s, a) => s + a, 0) * 100) / 100,
      lastDate: data.dates[data.dates.length - 1],
      category: detectCategory(payee),
    });
  }

  // Sort subscriptions by avgAmount descending
  subscriptions.sort((a, b) => b.avgAmount - a.avgAmount);

  // ── Detect Fixed Monthly Expenses ──────────────────────────────────────
  // Criteria: monthly recurring with very consistent amounts (CV < 0.15)
  const fixedExpenses: FixedExpense[] = [];

  for (const [payee, data] of payeeMap) {
    const months = new Set(data.dates.map((d) => d.slice(0, 7)));
    if (months.size < 2) continue;

    const avg = data.amounts.reduce((s, a) => s + a, 0) / data.amounts.length;
    if (avg < 5) continue;

    const variance = data.amounts.reduce((s, a) => s + (a - avg) ** 2, 0) / data.amounts.length;
    const stdDev = Math.sqrt(variance);
    const consistency = avg > 0 ? Math.max(0, 1 - stdDev / avg) : 0;

    // Must be highly consistent AND appear monthly
    if (consistency < 0.7) continue;

    fixedExpenses.push({
      payee,
      avgMonthly: Math.round(avg * 100) / 100,
      monthsActive: months.size,
      totalSpent: Math.round(data.amounts.reduce((s, a) => s + a, 0) * 100) / 100,
      consistency: Math.round(consistency * 100) / 100,
      lastDate: data.dates[data.dates.length - 1],
    });
  }

  fixedExpenses.sort((a, b) => b.avgMonthly - a.avgMonthly);

  // Total monthly fixed
  const totalMonthlyFixed = fixedExpenses.reduce((s, e) => s + e.avgMonthly, 0);

  // ── Frequent Payees (all expenses, sorted by count) ────────────────────
  const frequentPayees: FrequentPayee[] = [];

  for (const [payee, data] of payeeMap) {
    frequentPayees.push({
      payee,
      count: data.amounts.length,
      totalSpent: Math.round(data.amounts.reduce((s, a) => s + a, 0) * 100) / 100,
      avgAmount: Math.round((data.amounts.reduce((s, a) => s + a, 0) / data.amounts.length) * 100) / 100,
      firstDate: data.dates[0],
      lastDate: data.dates[data.dates.length - 1],
    });
  }

  frequentPayees.sort((a, b) => b.count - a.count);

  return {
    subscriptions,
    fixedExpenses,
    frequentPayees: frequentPayees.slice(0, 50), // Top 50
    totalMonthlyFixed: Math.round(totalMonthlyFixed * 100) / 100,
  };
}
