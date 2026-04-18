"use client";

import { useState, useEffect, useCallback } from "react";

// ── Types ──────────────────────────────────────────────────────────────────

interface Subscription {
  payee: string;
  avgAmount: number;
  lastAmount: number;
  frequency: string;
  monthsActive: number;
  totalSpent: number;
  lastDate: string;
  category: string;
}

interface FixedExpense {
  payee: string;
  avgMonthly: number;
  monthsActive: number;
  totalSpent: number;
  consistency: number;
  lastDate: string;
}

interface FrequentPayee {
  payee: string;
  count: number;
  totalSpent: number;
  avgAmount: number;
  firstDate: string;
  lastDate: string;
}

interface Data {
  subscriptions: Subscription[];
  fixedExpenses: FixedExpense[];
  frequentPayees: FrequentPayee[];
  totalMonthlyFixed: number;
}

// ── Helpers ────────────────────────────────────────────────────────────────

function formatMoney(n: number): string {
  return "¥" + n.toLocaleString("zh-CN", { maximumFractionDigits: 2 });
}

function formatMonth(d: Date): string {
  return d.toISOString().slice(0, 7);
}

const TABS = [
  { key: "subs", label: "自动订阅" },
  { key: "fixed", label: "固定支出" },
  { key: "freq", label: "高频消费" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

const CATEGORY_COLORS: Record<string, string> = {
  "AI/开发工具": "text-violet-400 bg-violet-500/10",
  "云服务": "text-cyan-400 bg-cyan-500/10",
  "视频/音乐": "text-pink-400 bg-pink-500/10",
  "网盘/存储": "text-amber-400 bg-amber-500/10",
  "手机充值": "text-emerald-400 bg-emerald-500/10",
  "保险": "text-blue-400 bg-blue-500/10",
  "Apple": "text-zinc-300 bg-zinc-500/10",
  "生活缴费": "text-orange-400 bg-orange-500/10",
  "其他订阅": "text-zinc-400 bg-white/5",
};

const FREQ_LABELS: Record<string, string> = {
  monthly: "每月",
  yearly: "每年",
  irregular: "不定期",
};

// ── Component ──────────────────────────────────────────────────────────────

export default function RecurringPage() {
  const now = new Date();
  const [tab, setTab] = useState<TabKey>("subs");
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);

  // Time range
  const [fromMonth, setFromMonth] = useState(
    formatMonth(new Date(now.getFullYear(), now.getMonth() - 6, 1))
  );
  const [toMonth, setToMonth] = useState(formatMonth(now));

  // Category filter for subscriptions
  const [categoryFilter, setCategoryFilter] = useState("all");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [y, m] = toMonth.split("-").map(Number);
      const lastDay = new Date(y, m, 0).getDate();
      const url = `/api/insights/recurring?from=${fromMonth}-01&to=${toMonth}-${lastDay}`;
      const res = await fetch(url);
      setData(await res.json());
    } catch {
      setData(null);
    }
    setLoading(false);
  }, [fromMonth, toMonth]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-white">消费洞察</h1>
        <div className="glass-card p-12 text-center text-zinc-500">加载中...</div>
      </div>
    );
  }

  // Get unique categories
  const categories = Array.from(new Set(data.subscriptions.map((s) => s.category)));

  // Filter subscriptions by category
  const filteredSubs =
    categoryFilter === "all"
      ? data.subscriptions
      : data.subscriptions.filter((s) => s.category === categoryFilter);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">消费洞察</h1>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-zinc-500">月固定支出</span>
          <span className="text-lg font-bold text-amber-400 font-mono">
            {formatMoney(data.totalMonthlyFixed)}
          </span>
        </div>
      </div>

      {/* Time range */}
      <div className="glass-card px-4 py-3 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-zinc-500">时间范围</span>
          <input
            type="month"
            value={fromMonth}
            onChange={(e) => setFromMonth(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-zinc-300 text-sm focus:outline-none focus:border-violet-500"
          />
          <span className="text-zinc-500">到</span>
          <input
            type="month"
            value={toMonth}
            onChange={(e) => setToMonth(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-zinc-300 text-sm focus:outline-none focus:border-violet-500"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm rounded-lg transition-colors ${
              tab === t.key
                ? "bg-violet-600 text-white"
                : "bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Subscriptions Tab ── */}
      {tab === "subs" && (
        <div className="space-y-4">
          {/* Category filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setCategoryFilter("all")}
              className={`px-2.5 py-1 text-xs rounded-lg transition-colors ${
                categoryFilter === "all"
                  ? "bg-violet-600 text-white"
                  : "bg-white/5 text-zinc-400 hover:text-white"
              }`}
            >
              全部
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 text-xs rounded-lg transition-colors ${
                  categoryFilter === cat
                    ? "bg-violet-600 text-white"
                    : `${CATEGORY_COLORS[cat] || "bg-white/5 text-zinc-400"} hover:opacity-80`
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Summary */}
          <div className="grid grid-cols-3 gap-3">
            <div className="glass-card p-3 text-center">
              <p className="text-xs text-zinc-500">订阅数</p>
              <p className="text-xl font-bold text-white">{filteredSubs.length}</p>
            </div>
            <div className="glass-card p-3 text-center">
              <p className="text-xs text-zinc-500">月均总计</p>
              <p className="text-xl font-bold text-amber-400 font-mono">
                {formatMoney(
                  filteredSubs.reduce((s, sub) => s + sub.avgAmount, 0)
                )}
              </p>
            </div>
            <div className="glass-card p-3 text-center">
              <p className="text-xs text-zinc-500">累计花费</p>
              <p className="text-xl font-bold text-red-400 font-mono">
                {formatMoney(
                  filteredSubs.reduce((s, sub) => s + sub.totalSpent, 0)
                )}
              </p>
            </div>
          </div>

          {/* Subscription list */}
          <div className="space-y-2">
            {filteredSubs.map((sub) => (
              <div key={sub.payee} className="glass-card p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-white">{sub.payee}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded ${CATEGORY_COLORS[sub.category] || "bg-white/5 text-zinc-400"}`}>
                      {sub.category}
                    </span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                      sub.frequency === "monthly"
                        ? "bg-emerald-500/10 text-emerald-400"
                        : sub.frequency === "yearly"
                        ? "bg-blue-500/10 text-blue-400"
                        : "bg-white/5 text-zinc-400"
                    }`}>
                      {FREQ_LABELS[sub.frequency] || sub.frequency}
                    </span>
                  </div>
                  <span className="text-sm font-mono text-amber-400">
                    {formatMoney(sub.avgAmount)}/月
                  </span>
                </div>
                <div className="flex items-center justify-between mt-2 text-[11px] text-zinc-500">
                  <span>活跃 {sub.monthsActive} 个月 · 最近 {sub.lastDate}</span>
                  <span>累计 {formatMoney(sub.totalSpent)}</span>
                </div>
              </div>
            ))}
            {filteredSubs.length === 0 && (
              <div className="glass-card p-8 text-center text-zinc-500">没有检测到订阅</div>
            )}
          </div>
        </div>
      )}

      {/* ── Fixed Expenses Tab ── */}
      {tab === "fixed" && (
        <div className="space-y-4">
          <div className="glass-card p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-zinc-400">月固定支出合计</span>
              <span className="text-lg font-bold text-amber-400 font-mono">
                {formatMoney(data.totalMonthlyFixed)}
              </span>
            </div>
            <div className="h-2 bg-white/5 rounded-full overflow-hidden">
              {data.fixedExpenses.length > 0 && (
                <div className="flex h-full">
                  {data.fixedExpenses.map((exp, i) => {
                    const pct = (exp.avgMonthly / data.totalMonthlyFixed) * 100;
                    const colors = [
                      "bg-violet-500", "bg-cyan-500", "bg-emerald-500",
                      "bg-amber-500", "bg-pink-500", "bg-orange-500",
                      "bg-blue-500", "bg-red-500",
                    ];
                    return (
                      <div
                        key={exp.payee}
                        className={`${colors[i % colors.length]} h-full transition-all`}
                        style={{ width: `${pct}%` }}
                        title={`${exp.payee}: ${formatMoney(exp.avgMonthly)}`}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            {data.fixedExpenses.map((exp) => (
              <div key={exp.payee} className="glass-card p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-white">{exp.payee}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400">
                      稳定 {(exp.consistency * 100).toFixed(0)}%
                    </span>
                  </div>
                  <span className="text-sm font-mono text-amber-400">
                    {formatMoney(exp.avgMonthly)}/月
                  </span>
                </div>
                <div className="flex items-center justify-between mt-2 text-[11px] text-zinc-500">
                  <span>活跃 {exp.monthsActive} 个月</span>
                  <span>累计 {formatMoney(exp.totalSpent)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Frequent Payees Tab ── */}
      {tab === "freq" && (
        <div className="space-y-2">
          {data.frequentPayees.map((fp, idx) => (
            <div key={fp.payee} className="glass-card p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-xs text-zinc-600 w-6 text-right font-mono">
                    {idx + 1}
                  </span>
                  <div>
                    <span className="text-sm font-medium text-white">{fp.payee}</span>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      {fp.firstDate.slice(0, 7)} ~ {fp.lastDate.slice(0, 7)} · 均 {formatMoney(fp.avgAmount)}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-sm font-mono text-white">{fp.count} 次</span>
                  <div className="text-[11px] text-zinc-500 font-mono">
                    {formatMoney(fp.totalSpent)}
                  </div>
                </div>
              </div>
              {/* Frequency bar */}
              <div className="mt-2 h-1 bg-white/5 rounded-full overflow-hidden">
                <div
                  className="h-full bg-violet-500/60 rounded-full"
                  style={{
                    width: `${Math.min((fp.count / (data.frequentPayees[0]?.count || 1)) * 100, 100)}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
