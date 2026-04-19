"use client";

import { useState, useEffect, useCallback } from "react";
import { DailyChart } from "@/components/daily/daily-chart";

function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

interface Transaction {
  id: number;
  description: string | null;
  payee: string | null;
  amount: number;
  type: string;
  date: string;
  categoryId: number | null;
  notes: string | null;
}

type QuickRange = "this_month" | "last_month" | "last_7d" | "last_30d";

function getRangeFromQuick(range: QuickRange): { from: string; to: string } {
  const now = new Date();
  const to = formatDate(now);

  switch (range) {
    case "this_month": {
      const from = new Date(now.getFullYear(), now.getMonth(), 1);
      return { from: formatDate(from), to };
    }
    case "last_month": {
      const from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const to = new Date(now.getFullYear(), now.getMonth(), 0);
      return { from: formatDate(from), to: formatDate(to) };
    }
    case "last_7d": {
      const from = new Date(now);
      from.setDate(from.getDate() - 6);
      return { from: formatDate(from), to };
    }
    case "last_30d": {
      const from = new Date(now);
      from.setDate(from.getDate() - 29);
      return { from: formatDate(from), to };
    }
  }
}

const QUICK_RANGES: { key: QuickRange; label: string }[] = [
  { key: "this_month", label: "本月" },
  { key: "last_month", label: "上月" },
  { key: "last_7d", label: "近7天" },
  { key: "last_30d", label: "近30天" },
];

export default function DailyPage() {
  const now = new Date();
  const [activeRange, setActiveRange] = useState<QuickRange>("this_month");
  const [fromDate, setFromDate] = useState(
    formatDate(new Date(now.getFullYear(), now.getMonth(), 1))
  );
  const [toDate, setToDate] = useState(formatDate(now));

  const [dailyData, setDailyData] = useState<
    { date: string; income: number; expenses: number; allowance: number | null }[]
  >([]);
  const [todayBudget, setTodayBudget] = useState<{
    date: string; allowance: number; balance: number; daysToPayday: number;
  } | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  const dateFrom = activeRange
    ? getRangeFromQuick(activeRange).from
    : fromDate;
  const dateTo = activeRange ? getRangeFromQuick(activeRange).to : toDate;

  const fetchDailyData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/insights/daily?from=${dateFrom}&to=${dateTo}`
      );
      const data = await res.json();
      setDailyData(data.daily || []);
      setTodayBudget(data.todayBudget || null);
      // Auto-select the latest date with transactions
      if (data.daily?.length > 0) {
        setSelectedDate(data.daily[data.daily.length - 1].date);
      } else {
        setSelectedDate(null);
      }
    } catch {
      setDailyData([]);
      setSelectedDate(null);
    }
    setLoading(false);
  }, [dateFrom, dateTo]);

  useEffect(() => {
    fetchDailyData();
  }, [fetchDailyData]);

  useEffect(() => {
    if (!selectedDate) {
      setTransactions([]);
      return;
    }
    fetch(
      `/api/transactions?dateFrom=${selectedDate}&dateTo=${selectedDate}`
    )
      .then((res) => res.json())
      .then((data) => setTransactions(Array.isArray(data) ? data : []))
      .catch(() => setTransactions([]));
  }, [selectedDate]);

  const handleQuickRange = (range: QuickRange) => {
    setActiveRange(range);
    const { from, to } = getRangeFromQuick(range);
    setFromDate(from);
    setToDate(to);
  };

  const handleManualDate = (field: "from" | "to", value: string) => {
    setActiveRange("" as QuickRange);
    if (field === "from") setFromDate(value);
    else setToDate(value);
  };

  // Summary stats
  const totalIncome = dailyData.reduce((s, d) => s + d.income, 0);
  const totalExpenses = dailyData.reduce((s, d) => s + d.expenses, 0);
  const daysWithData = dailyData.length;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">每日收支</h1>

      {/* Filter bar */}
      <div className="glass-card px-4 py-3 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5">
          {QUICK_RANGES.map((r) => (
            <button
              key={r.key}
              onClick={() => handleQuickRange(r.key)}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                activeRange === r.key
                  ? "bg-violet-600 text-white"
                  : "bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <div className="h-5 w-px bg-white/10" />
        <div className="flex items-center gap-2 text-sm">
          <span className="text-zinc-500">从</span>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => handleManualDate("from", e.target.value)}
            className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-zinc-300 text-sm focus:outline-none focus:border-violet-500"
          />
          <span className="text-zinc-500">到</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => handleManualDate("to", e.target.value)}
            className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-zinc-300 text-sm focus:outline-none focus:border-violet-500"
          />
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-4">
          <p className="text-sm text-zinc-400">总支出</p>
          <p className="text-xl font-semibold text-red-400">
            ¥{totalExpenses.toLocaleString("zh-CN", { maximumFractionDigits: 0 })}
          </p>
        </div>
        <div className="glass-card p-4">
          <p className="text-sm text-zinc-400">总收入</p>
          <p className="text-xl font-semibold text-emerald-400">
            ¥{totalIncome.toLocaleString("zh-CN", { maximumFractionDigits: 0 })}
          </p>
        </div>
        <div className="glass-card p-4">
          <p className="text-sm text-zinc-400">日均支出</p>
          <p className="text-xl font-semibold text-violet-400">
            ¥{(daysWithData > 0 ? totalExpenses / daysWithData : 0).toLocaleString("zh-CN", { maximumFractionDigits: 0 })}
          </p>
        </div>
        {todayBudget && (
          <div className="glass-card p-4 border border-violet-500/20">
            <p className="text-sm text-zinc-400">今日可花</p>
            <p className="text-xl font-semibold text-violet-400">
              ¥{todayBudget.allowance.toLocaleString("zh-CN", { maximumFractionDigits: 0 })}
            </p>
            <p className="text-xs text-zinc-500 mt-1">距发薪 {todayBudget.daysToPayday} 天</p>
          </div>
        )}
      </div>

      {loading ? (
        <div className="glass-card p-12 text-center text-zinc-500">加载中...</div>
      ) : (
        <>
          <DailyChart
            data={dailyData}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
          />

          {/* Transaction detail for selected date */}
          {selectedDate && (
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">
                {selectedDate} 交易明细
              </h3>
              {transactions.length === 0 ? (
                <p className="text-zinc-500 text-sm">该日无交易记录</p>
              ) : (
              <>
                <div className="flex gap-6 mb-4 pb-3 border-b border-white/10">
                  <div>
                    <p className="text-xs text-zinc-500">支出</p>
                    <p className="text-base font-semibold text-red-400">
                      -¥{transactions.filter(t => t.type === "expense").reduce((s, t) => s + Math.abs(t.amount), 0).toLocaleString("zh-CN", { maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500">收入</p>
                    <p className="text-base font-semibold text-emerald-400">
                      +¥{transactions.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0).toLocaleString("zh-CN", { maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500">净额</p>
                    <p className={`text-base font-semibold ${
                      transactions.reduce((s, t) => s + (t.type === "income" ? t.amount : -Math.abs(t.amount)), 0) >= 0
                        ? "text-emerald-400" : "text-red-400"
                    }`}>
                      ¥{transactions.reduce((s, t) => s + (t.type === "income" ? t.amount : -Math.abs(t.amount)), 0).toLocaleString("zh-CN", { maximumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>
                <div className="space-y-2">
                  {transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between py-2 border-b border-white/5 last:border-0"
                    >
                      <div>
                        <p className="text-sm text-zinc-300">{tx.description || tx.payee || "无描述"}</p>
                        {tx.notes && (
                          <p className="text-xs text-zinc-500">{tx.notes}</p>
                        )}
                      </div>
                      <p
                        className={`text-sm font-medium ${
                          tx.type === "income" ? "text-emerald-400" : "text-red-400"
                        }`}
                      >
                        {tx.type === "income" ? "+" : "-"}¥
                        {Math.abs(tx.amount).toLocaleString("zh-CN", {
                          maximumFractionDigits: 2,
                        })}
                      </p>
                    </div>
                  ))}
                </div>
              </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
