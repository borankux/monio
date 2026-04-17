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
