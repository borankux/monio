"use client";

import { useState, useEffect, useCallback } from "react";
import { SpendingBreakdown } from "@/components/analysis/spending-breakdown";
import { MonthlyTrends } from "@/components/analysis/monthly-trends";
import { IncomeExpensesChart } from "@/components/analysis/income-expenses-chart";

function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function formatMonth(d: Date): string {
  return d.toISOString().slice(0, 7);
}

type QuickRange = "3m" | "6m" | "ytd" | "all";

function getRangeFromQuick(range: QuickRange): { from: string; to: string } {
  const now = new Date();
  const to = formatDate(now);

  switch (range) {
    case "3m": {
      const from = new Date(now.getFullYear(), now.getMonth() - 3, 1);
      return { from: formatDate(from), to };
    }
    case "6m": {
      const from = new Date(now.getFullYear(), now.getMonth() - 6, 1);
      return { from: formatDate(from), to };
    }
    case "ytd": {
      const from = new Date(now.getFullYear(), 0, 1);
      return { from: formatDate(from), to };
    }
    case "all": {
      return { from: "2020-01-01", to };
    }
  }
}

const QUICK_RANGES: { key: QuickRange; label: string }[] = [
  { key: "3m", label: "近3月" },
  { key: "6m", label: "近6月" },
  { key: "ytd", label: "今年" },
  { key: "all", label: "全部" },
];

export default function AnalysisPage() {
  const now = new Date();
  const [activeRange, setActiveRange] = useState<QuickRange>("3m");
  const [fromMonth, setFromMonth] = useState(
    formatMonth(new Date(now.getFullYear(), now.getMonth() - 3, 1))
  );
  const [toMonth, setToMonth] = useState(formatMonth(now));

  const [spending, setSpending] = useState([]);
  const [cashflow, setCashflow] = useState([]);
  const [loading, setLoading] = useState(true);

  const dateFrom = activeRange
    ? getRangeFromQuick(activeRange).from
    : `${fromMonth}-01`;
  const dateTo = activeRange
    ? getRangeFromQuick(activeRange).to
    : `${toMonth}-${new Date(parseInt(toMonth.slice(0, 4)), parseInt(toMonth.slice(5, 7)), 0).getDate()}`;

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [spendingRes, cashflowRes] = await Promise.all([
        fetch(`/api/insights/spending?from=${dateFrom}&to=${dateTo}`),
        fetch(`/api/insights/cashflow?from=${dateFrom}&to=${dateTo}`),
      ]);
      setSpending(await spendingRes.json());
      setCashflow(await cashflowRes.json());
    } catch {
      setSpending([]);
      setCashflow([]);
    }
    setLoading(false);
  }, [dateFrom, dateTo]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleQuickRange = (range: QuickRange) => {
    setActiveRange(range);
    const { from, to } = getRangeFromQuick(range);
    setFromMonth(from.slice(0, 7));
    setToMonth(to.slice(0, 7));
  };

  const handleManualDate = (field: "from" | "to", value: string) => {
    setActiveRange("" as QuickRange);
    if (field === "from") setFromMonth(value);
    else setToMonth(value);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">消费分析</h1>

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
            type="month"
            value={fromMonth}
            onChange={(e) => handleManualDate("from", e.target.value)}
            className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-zinc-300 text-sm focus:outline-none focus:border-violet-500"
          />
          <span className="text-zinc-500">到</span>
          <input
            type="month"
            value={toMonth}
            onChange={(e) => handleManualDate("to", e.target.value)}
            className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-zinc-300 text-sm focus:outline-none focus:border-violet-500"
          />
        </div>
      </div>

      {loading ? (
        <div className="glass-card p-12 text-center text-zinc-500">加载中...</div>
      ) : (
        <>
          <SpendingBreakdown data={spending} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <MonthlyTrends data={cashflow} />
            <IncomeExpensesChart data={cashflow} />
          </div>
        </>
      )}
    </div>
  );
}
