"use client";

import { useState, useEffect, useMemo } from "react";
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
  monthlyDueDay: number | null;
  startDate: string;
  notes: string | null;
}

const typeLabels: Record<string, string> = {
  personal: "民间",
  credit_card: "信用卡",
  loan: "贷款",
  installment: "分期",
};

type SortKey = "remaining-desc" | "remaining-asc" | "payment-desc" | "payment-asc" | "rate-desc";
const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "remaining-desc", label: "剩余金额 ↓" },
  { key: "remaining-asc", label: "剩余金额 ↑" },
  { key: "payment-desc", label: "月供 ↓" },
  { key: "payment-asc", label: "月供 ↑" },
  { key: "rate-desc", label: "利率 ↓" },
];

function formatMoney(n: number): string {
  return "¥" + n.toLocaleString("zh-CN", { maximumFractionDigits: 0 });
}

export function DebtList() {
  const [debts, setDebts] = useState<Debt[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editDebt, setEditDebt] = useState<Debt | null>(null);
  const [paymentDebt, setPaymentDebt] = useState<Debt | null>(null);

  // Filters
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"active" | "paid" | "all">("active");
  const [sortBy, setSortBy] = useState<SortKey>("remaining-desc");

  const loadDebts = async () => {
    const res = await fetch("/api/debts");
    setDebts(await res.json());
  };

  useEffect(() => { loadDebts(); }, []);

  const filteredDebts = useMemo(() => {
    let list = [...debts];

    // Type filter
    if (typeFilter !== "all") {
      list = list.filter((d) => d.type === typeFilter);
    }

    // Status filter
    if (statusFilter === "active") {
      list = list.filter((d) => d.remaining > 0);
    } else if (statusFilter === "paid") {
      list = list.filter((d) => d.remaining <= 0);
    }

    // Sort
    switch (sortBy) {
      case "remaining-desc":
        list.sort((a, b) => b.remaining - a.remaining);
        break;
      case "remaining-asc":
        list.sort((a, b) => a.remaining - b.remaining);
        break;
      case "payment-desc":
        list.sort((a, b) => b.monthlyPayment - a.monthlyPayment);
        break;
      case "payment-asc":
        list.sort((a, b) => a.monthlyPayment - b.monthlyPayment);
        break;
      case "rate-desc":
        list.sort((a, b) => (b.interestRate ?? 0) - (a.interestRate ?? 0));
        break;
    }

    return list;
  }, [debts, typeFilter, statusFilter, sortBy]);

  const totalRemaining = filteredDebts.reduce((s, d) => s + d.remaining, 0);
  const totalMonthly = filteredDebts.reduce((s, d) => s + d.monthlyPayment, 0);

  // Get unique types from data
  const debtTypes = useMemo(() => {
    const types = new Set(debts.map((d) => d.type));
    return Array.from(types);
  }, [debts]);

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

      {/* Filter bar */}
      <div className="glass-card px-4 py-3 flex flex-wrap items-center gap-3">
        {/* Type filter */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setTypeFilter("all")}
            className={`px-2.5 py-1 text-xs rounded-lg transition-colors ${
              typeFilter === "all"
                ? "bg-violet-600 text-white"
                : "bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10"
            }`}
          >
            全部类型
          </button>
          {debtTypes.map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-2.5 py-1 text-xs rounded-lg transition-colors ${
                typeFilter === t
                  ? "bg-violet-600 text-white"
                  : "bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10"
              }`}
            >
              {typeLabels[t] ?? t}
            </button>
          ))}
        </div>

        <div className="h-5 w-px bg-white/10" />

        {/* Status filter */}
        <div className="flex items-center gap-1.5">
          {([["active", "进行中"], ["paid", "已还清"], ["all", "全部"]] as const).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setStatusFilter(key)}
              className={`px-2.5 py-1 text-xs rounded-lg transition-colors ${
                statusFilter === key
                  ? "bg-violet-600 text-white"
                  : "bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="h-5 w-px bg-white/10" />

        {/* Sort */}
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortKey)}
          className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-xs text-zinc-300 focus:outline-none focus:border-violet-500"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.key} value={opt.key}>{opt.label}</option>
          ))}
        </select>
      </div>

      <div className="divide-y divide-white/5">
        {filteredDebts.map((debt) => {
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
        {filteredDebts.length === 0 && (
          <div className="glass-card p-8 text-center text-zinc-500">
            没有匹配的债务
          </div>
        )}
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
