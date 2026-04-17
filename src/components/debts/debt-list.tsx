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
