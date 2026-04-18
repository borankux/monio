"use client";

import { useState, useEffect } from "react";

interface UpcomingBill {
  name: string;
  amount: number;
  date: string;
  type: "recurring" | "debt";
}

interface WarningData {
  currentBalance: number;
  totalBillsRemaining: number;
  remainingAfterBills: number;
  bills: UpcomingBill[];
  status: "safe" | "tight" | "danger";
  daysLeft: number;
  nextPayDate: string;
}

function formatMoney(n: number): string {
  return "¥" + n.toLocaleString("zh-CN", { maximumFractionDigits: 0 });
}

const STATUS_CONFIG = {
  safe: { color: "text-emerald-400", bg: "bg-emerald-500/10", label: "安全" },
  tight: { color: "text-amber-400", bg: "bg-amber-500/10", label: "紧张" },
  danger: { color: "text-red-400", bg: "bg-red-500/10", label: "危险" },
};

export function CashflowWarning() {
  const [data, setData] = useState<WarningData | null>(null);

  useEffect(() => {
    fetch("/api/insights/cashflow-warning")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) return null;

  const cfg = STATUS_CONFIG[data.status];

  return (
    <div className="glass-card p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-white">本月现金流</h2>
        <span className={`text-xs px-2 py-1 rounded-full ${cfg.bg} ${cfg.color} font-medium`}>
          {cfg.label} · 距发薪 {data.daysLeft} 天
        </span>
      </div>

      {/* Three key numbers */}
      <div className="grid grid-cols-3 gap-4 mb-4">
        <div>
          <p className="text-[11px] text-zinc-500 mb-1">当前余额</p>
          <p className="text-lg font-bold text-white font-mono">
            {formatMoney(data.currentBalance)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-zinc-500 mb-1">待扣账单</p>
          <p className="text-lg font-bold text-red-400 font-mono">
            -{formatMoney(data.totalBillsRemaining)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-zinc-500 mb-1">发薪前余额</p>
          <p className={`text-lg font-bold font-mono ${
            data.remainingAfterBills >= 0 ? "text-emerald-400" : "text-red-400"
          }`}>
            {formatMoney(data.remainingAfterBills)}
          </p>
          <p className="text-[10px] text-zinc-600">含预计收入</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-white/5 rounded-full overflow-hidden mb-4">
        <div
          className={`h-full rounded-full transition-all ${
            data.status === "safe"
              ? "bg-emerald-500"
              : data.status === "tight"
              ? "bg-amber-500"
              : "bg-red-500"
          }`}
          style={{
            width: `${Math.max(0, Math.min(100, (data.remainingAfterBills / data.currentBalance) * 100))}%`,
          }}
        />
      </div>

      {/* Upcoming bills */}
      <div className="space-y-1.5 max-h-[160px] overflow-auto">
        {data.bills.map((bill, i) => (
          <div key={i} className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-zinc-500 font-mono w-[52px]">
                {bill.date.slice(5)}
              </span>
              <span className="text-zinc-300 truncate max-w-[200px]">{bill.name}</span>
            </div>
            <span className="text-zinc-400 font-mono text-xs">
              -{formatMoney(bill.amount)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
