"use client";

import { useState } from "react";

interface DebtFormProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  initial?: {
    id?: number;
    name: string;
    type: string;
    totalAmount: number;
    remaining: number;
    interestRate: number | null;
    monthlyPayment: number;
    monthlyDueDay: number | null;
    startDate: string;
    notes: string | null;
  } | null;
}

const debtTypes = [
  { value: "personal", label: "民间借贷" },
  { value: "credit_card", label: "信用卡" },
  { value: "loan", label: "贷款" },
  { value: "installment", label: "分期" },
];

export function DebtForm({ open, onClose, onSaved, initial }: DebtFormProps) {
  const isEdit = !!initial?.id;
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    type: initial?.type ?? "personal",
    totalAmount: initial?.totalAmount?.toString() ?? "",
    remaining: initial?.remaining?.toString() ?? "",
    interestRate: initial?.interestRate?.toString() ?? "",
    monthlyPayment: initial?.monthlyPayment?.toString() ?? "",
    monthlyDueDay: initial?.monthlyDueDay?.toString() ?? "",
    startDate: initial?.startDate ?? new Date().toISOString().slice(0, 10),
    notes: initial?.notes ?? "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      type: form.type,
      totalAmount: Number(form.totalAmount),
      remaining: Number(form.remaining),
      interestRate: form.interestRate ? Number(form.interestRate) : null,
      monthlyPayment: Number(form.monthlyPayment),
      monthlyDueDay: form.monthlyDueDay ? Number(form.monthlyDueDay) : null,
      startDate: form.startDate,
      notes: form.notes || null,
    };

    if (isEdit) {
      await fetch(`/api/debts/${initial!.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } else {
      await fetch("/api/debts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
    onSaved();
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="glass-card p-6 w-full max-w-md mx-4">
        <h3 className="text-lg font-semibold text-white mb-4">
          {isEdit ? "编辑债务" : "添加债务"}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-violet-500"
            placeholder="名称"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <select
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
          >
            {debtTypes.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input
              className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-violet-500"
              placeholder="总额"
              type="number"
              value={form.totalAmount}
              onChange={(e) => setForm({ ...form, totalAmount: e.target.value })}
              required
            />
            <input
              className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-violet-500"
              placeholder="剩余"
              type="number"
              value={form.remaining}
              onChange={(e) => setForm({ ...form, remaining: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-violet-500"
              placeholder="月还金额"
              type="number"
              value={form.monthlyPayment}
              onChange={(e) => setForm({ ...form, monthlyPayment: e.target.value })}
              required
            />
            <input
              className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-violet-500"
              placeholder="年利率 %"
              type="number"
              value={form.interestRate}
              onChange={(e) => setForm({ ...form, interestRate: e.target.value })}
            />
          </div>
          <input
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-violet-500"
            type="date"
            value={form.startDate}
            onChange={(e) => setForm({ ...form, startDate: e.target.value })}
          />
          <textarea
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-violet-500 resize-none"
            placeholder="备注"
            rows={2}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 text-sm text-zinc-400 hover:text-white transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 text-sm bg-violet-600 hover:bg-violet-500 text-white rounded-lg transition-colors"
            >
              {isEdit ? "保存" : "添加"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
