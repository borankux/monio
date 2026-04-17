"use client";

import { useState, useCallback } from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { LayoutList, Rows3, PieChartIcon } from "lucide-react";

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

type ViewMode = "detail" | "compact" | "chart";

function formatMoney(n: number): string {
  if (Math.abs(n) >= 10000) return `¥${(n / 10000).toFixed(1)}万`;
  return "¥" + n.toLocaleString("zh-CN", { maximumFractionDigits: 0 });
}

function formatMoneyFull(n: number): string {
  return "¥" + n.toLocaleString("zh-CN", { maximumFractionDigits: 0 });
}

function progressColor(interestRate: number | null): string {
  if (interestRate === null || interestRate === 0) return "bg-blue-500";
  if (interestRate >= 15) return "bg-red-500";
  if (interestRate >= 8) return "bg-amber-500";
  return "bg-emerald-500";
}

function progressStroke(interestRate: number | null): string {
  if (interestRate === null || interestRate === 0) return "#3b82f6";
  if (interestRate >= 15) return "#ef4444";
  if (interestRate >= 8) return "#f59e0b";
  return "#10b981";
}

const CHART_COLORS = [
  "#6366f1", "#8b5cf6", "#06b6d4", "#10b981", "#f59e0b",
  "#ef4444", "#ec4899", "#14b8a6", "#f97316", "#84cc16",
];

const viewModes: { key: ViewMode; icon: typeof LayoutList; label: string }[] = [
  { key: "compact", icon: Rows3, label: "紧凑" },
  { key: "detail", icon: LayoutList, label: "详细" },
  { key: "chart", icon: PieChartIcon, label: "图表" },
];

// ── Compact row: single line per debt ──────────────────────────────────────

function DebtCompactRow({ debt, hidden, onToggle }: {
  debt: DebtEntry;
  hidden: boolean;
  onToggle: () => void;
}) {
  const progress = debt.totalAmount > 0
    ? ((debt.totalAmount - debt.remaining) / debt.totalAmount) * 100
    : 0;

  return (
    <div
      className={`flex items-center gap-3 py-2 px-1 rounded-lg transition-all ${
        hidden ? "opacity-30" : "hover:bg-white/5"
      }`}
    >
      <button
        onClick={onToggle}
        className={`w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
          hidden
            ? "border-zinc-600 bg-transparent"
            : "border-violet-500 bg-violet-500/20"
        }`}
        title={hidden ? "显示" : "隐藏"}
      >
        {!hidden && <span className="text-[10px] text-violet-300">✓</span>}
      </button>
      <span className={`text-sm font-medium w-24 truncate ${hidden ? "text-zinc-600" : "text-white"}`}>
        {debt.name}
      </span>
      <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${progressColor(debt.interestRate)} transition-all`}
          style={{ width: `${Math.min(progress, 100)}%` }}
        />
      </div>
      <span className={`text-xs font-mono w-20 text-right ${hidden ? "text-zinc-600" : "text-zinc-400"}`}>
        {formatMoney(debt.remaining)}
      </span>
      <span className={`text-[10px] w-24 text-right ${hidden ? "text-zinc-700" : "text-zinc-500"}`}>
        {debt.monthsLeft >= 999 ? "—" : `${debt.monthsLeft}月`}
      </span>
    </div>
  );
}

// ── Detail row: expanded with progress bar + info ──────────────────────────

function DebtDetailRow({ debt, hidden, onToggle }: {
  debt: DebtEntry;
  hidden: boolean;
  onToggle: () => void;
}) {
  const progress = debt.totalAmount > 0
    ? ((debt.totalAmount - debt.remaining) / debt.totalAmount) * 100
    : 0;

  return (
    <div className={`py-3 transition-all ${hidden ? "opacity-30" : ""}`}>
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-2">
          <button
            onClick={onToggle}
            className={`w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors ${
              hidden
                ? "border-zinc-600 bg-transparent"
                : "border-violet-500 bg-violet-500/20"
            }`}
            title={hidden ? "显示" : "隐藏"}
          >
            {!hidden && <span className="text-[10px] text-violet-300">✓</span>}
          </button>
          <span className={`text-sm font-medium ${hidden ? "text-zinc-600" : "text-white"}`}>
            {debt.name}
          </span>
        </div>
        <span className={`text-xs ${hidden ? "text-zinc-600" : "text-zinc-400"}`}>
          {formatMoneyFull(debt.remaining)} / {formatMoneyFull(debt.totalAmount)}
        </span>
      </div>
      <div className="h-2 bg-white/5 rounded-full overflow-hidden mb-1.5 ml-6">
        <div
          className={`h-full rounded-full ${progressColor(debt.interestRate)} transition-all`}
          style={{ width: `${Math.min(progress, 100)}%` }}
        />
      </div>
      <div className={`flex items-center justify-between text-[11px] ml-6 ${
        hidden ? "text-zinc-700" : "text-zinc-500"
      }`}>
        <span>月还 {formatMoneyFull(debt.monthlyPayment)}</span>
        <span>
          {debt.monthsLeft >= 999
            ? "需设定还款计划"
            : `${debt.monthsLeft}个月后还清 · ${debt.payoffDate}`}
        </span>
      </div>
    </div>
  );
}

// ── Chart view: pie chart of debt proportions ──────────────────────────────

function DebtChartView({ debts, hiddenIds }: {
  debts: DebtEntry[];
  hiddenIds: Set<number>;
}) {
  const visibleDebts = debts.filter((d) => !hiddenIds.has(d.id));
  const total = visibleDebts.reduce((s, d) => s + d.remaining, 0);

  if (visibleDebts.length === 0) {
    return (
      <div className="h-[240px] flex items-center justify-center">
        <p className="text-sm text-zinc-500">点击左侧勾选框显示债务</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={visibleDebts}
              dataKey="remaining"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={90}
              paddingAngle={2}
            >
              {visibleDebts.map((d, i) => (
                <Cell
                  key={d.id}
                  fill={CHART_COLORS[debts.indexOf(d) % CHART_COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: "rgba(24,24,27,0.95)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: "8px",
                color: "#fff",
              }}
              formatter={(value) => formatMoneyFull(Number(value))}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="space-y-1.5">
        {visibleDebts.map((d) => {
          const i = debts.indexOf(d);
          const pct = total > 0 ? ((d.remaining / total) * 100).toFixed(0) : "0";
          return (
            <div key={d.id} className="flex items-center gap-2 text-sm">
              <div
                className="w-3 h-3 rounded-sm flex-shrink-0"
                style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
              />
              <span className="text-zinc-300 flex-1 truncate">{d.name}</span>
              <span className="text-zinc-400 font-mono text-xs">
                {formatMoney(d.remaining)}
              </span>
              <span className="text-zinc-500 text-xs w-8 text-right">{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────

export function DebtRoadmap({ initialData }: DebtRoadmapProps) {
  const [strategy, setStrategy] = useState<"avalanche" | "snowball">("avalanche");
  const [data, setData] = useState(initialData);
  const [viewMode, setViewMode] = useState<ViewMode>("compact");
  const [hiddenIds, setHiddenIds] = useState<Set<number>>(new Set());

  const handleStrategyChange = useCallback(async (s: "avalanche" | "snowball") => {
    setStrategy(s);
    const res = await fetch(`/api/insights/debt-roadmap?strategy=${s}`);
    const json = await res.json();
    setData(json);
  }, []);

  const toggleDebt = useCallback((id: number) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const visibleDebts = data.debts.filter((d) => !hiddenIds.has(d.id));
  const visibleRemaining = visibleDebts.reduce((s, d) => s + d.remaining, 0);
  const visibleOriginal = visibleDebts.reduce((s, d) => s + d.totalAmount, 0);
  const visibleRepaid = visibleOriginal - visibleRemaining;
  const visibleMonthly = visibleDebts.reduce((s, d) => s + d.monthlyPayment, 0);

  const overallProgress =
    visibleOriginal > 0 ? (visibleRepaid / visibleOriginal) * 100 : 0;

  // Compute visible freedom date
  const visibleFreedomDate =
    visibleDebts.length > 0
      ? visibleDebts.reduce(
          (max, d) => (d.payoffDate > max ? d.payoffDate : max),
          visibleDebts[0].payoffDate
        )
      : data.freedomDate;

  return (
    <div className="glass-card p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold text-white">债务路线图</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            全部还清: {visibleFreedomDate} · 每月 {formatMoney(visibleMonthly)}
            {hiddenIds.size > 0 && (
              <span className="text-zinc-600"> ({hiddenIds.size}项已隐藏)</span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* View mode toggle */}
          <div className="flex bg-white/5 rounded-lg p-0.5">
            {viewModes.map(({ key, icon: Icon, label }) => (
              <button
                key={key}
                onClick={() => setViewMode(key)}
                title={label}
                className={`p-1.5 rounded-md transition-all ${
                  viewMode === key
                    ? "bg-white/10 text-white"
                    : "text-zinc-500 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>
          {/* Strategy toggle */}
          <div className="flex gap-1 bg-white/5 rounded-lg p-0.5">
            <button
              onClick={() => handleStrategyChange("avalanche")}
              className={`px-2.5 py-1 text-[11px] rounded-md transition-all ${
                strategy === "avalanche"
                  ? "bg-white/10 text-white"
                  : "text-zinc-500 hover:text-white"
              }`}
            >
              雪崩
            </button>
            <button
              onClick={() => handleStrategyChange("snowball")}
              className={`px-2.5 py-1 text-[11px] rounded-md transition-all ${
                strategy === "snowball"
                  ? "bg-white/10 text-white"
                  : "text-zinc-500 hover:text-white"
              }`}
            >
              雪球
            </button>
          </div>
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
            className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-500 transition-all duration-500"
            style={{ width: `${Math.min(overallProgress, 100)}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-zinc-500 mt-1">
          <span>已还 {formatMoney(visibleRepaid)}</span>
          <span>剩余 {formatMoney(visibleRemaining)}</span>
        </div>
      </div>

      {/* Debt list / chart */}
      {viewMode === "chart" ? (
        <DebtChartView debts={data.debts} hiddenIds={hiddenIds} />
      ) : viewMode === "compact" ? (
        <div className="divide-y divide-white/5">
          {data.debts.map((debt) => (
            <DebtCompactRow
              key={debt.id}
              debt={debt}
              hidden={hiddenIds.has(debt.id)}
              onToggle={() => toggleDebt(debt.id)}
            />
          ))}
        </div>
      ) : (
        <div className="divide-y divide-white/5">
          {data.debts.map((debt) => (
            <DebtDetailRow
              key={debt.id}
              debt={debt}
              hidden={hiddenIds.has(debt.id)}
              onToggle={() => toggleDebt(debt.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
