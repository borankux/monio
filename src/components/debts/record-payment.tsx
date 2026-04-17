"use client";

import { useState } from "react";

interface RecordPaymentProps {
  debt: { id: number; name: string; remaining: number };
  open: boolean;
  onClose: () => void;
  onRecorded: () => void;
}

export function RecordPayment({ debt, open, onClose, onRecorded }: RecordPaymentProps) {
  const [amount, setAmount] = useState("");

  const handleRecord = async () => {
    const paymentAmount = Number(amount);
    if (paymentAmount <= 0) return;

    const newRemaining = Math.max(0, debt.remaining - paymentAmount);
    await fetch(`/api/debts/${debt.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ remaining: newRemaining }),
    });
    onRecorded();
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="glass-card p-6 w-full max-w-sm mx-4">
        <h3 className="text-lg font-semibold text-white mb-2">记录还款</h3>
        <p className="text-sm text-zinc-400 mb-4">{debt.name} · 剩余 ¥{debt.remaining.toLocaleString()}</p>
        <input
          className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-violet-500 mb-4"
          placeholder="还款金额"
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          autoFocus
        />
        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 text-sm text-zinc-400 hover:text-white transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleRecord}
            className="flex-1 px-4 py-2 text-sm bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors"
          >
            确认还款
          </button>
        </div>
      </div>
    </div>
  );
}
