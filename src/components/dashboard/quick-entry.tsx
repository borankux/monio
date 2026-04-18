"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus } from "lucide-react";

interface Category {
  id: number;
  name: string;
  type: string;
}

interface Account {
  id: number;
  name: string;
  type: string;
}

interface QuickEntryProps {
  onSaved?: () => void;
}

export function QuickEntry({ onSaved }: QuickEntryProps) {
  const [open, setOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [saving, setSaving] = useState(false);

  const [amount, setAmount] = useState("");
  const [type, setType] = useState<"expense" | "income">("expense");
  const [categoryId, setCategoryId] = useState("");
  const [accountId, setAccountId] = useState("1");
  const [payee, setPayee] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  useEffect(() => {
    if (open) {
      Promise.all([
        fetch("/api/categories").then((r) => r.json()),
        fetch("/api/accounts").then((r) => r.json()),
      ]).then(([cats, accs]) => {
        setCategories(Array.isArray(cats) ? cats : []);
        setAccounts(Array.isArray(accs) ? accs : []);
      });
    }
  }, [open]);

  const filteredCategories = categories.filter((c) =>
    type === "expense" ? c.type === "expense" : c.type === "income"
  );

  const handleSubmit = useCallback(async () => {
    if (!amount || !categoryId || !accountId) return;
    setSaving(true);

    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: type === "expense" ? -Math.abs(parseFloat(amount)) : Math.abs(parseFloat(amount)),
          type,
          categoryId: parseInt(categoryId),
          accountId: parseInt(accountId),
          payee: payee || null,
          description: payee || null,
          date,
          source: "manual",
        }),
      });

      if (res.ok) {
        setAmount("");
        setPayee("");
        setOpen(false);
        onSaved?.();
      }
    } catch {
      // silent
    }
    setSaving(false);
  }, [amount, categoryId, accountId, type, payee, date, onSaved]);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-violet-600 hover:bg-violet-500 text-white rounded-full shadow-lg shadow-violet-500/25 flex items-center justify-center transition-all hover:scale-105 z-50"
        title="快速记账"
      >
        <Plus className="w-6 h-6" />
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/60" onClick={() => setOpen(false)} />
      <div className="glass-card p-6 w-full max-w-md relative z-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">快速记账</h2>
          <button onClick={() => setOpen(false)} className="text-zinc-500 hover:text-white text-xl">
            &times;
          </button>
        </div>

        {/* Type toggle */}
        <div className="flex items-center gap-2 mb-4">
          <button
            onClick={() => { setType("expense"); setCategoryId(""); }}
            className={`flex-1 py-2 text-sm rounded-lg transition-colors ${
              type === "expense" ? "bg-red-500/20 text-red-400 border border-red-500/30" : "bg-white/5 text-zinc-400"
            }`}
          >
            支出
          </button>
          <button
            onClick={() => { setType("income"); setCategoryId(""); }}
            className={`flex-1 py-2 text-sm rounded-lg transition-colors ${
              type === "income" ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" : "bg-white/5 text-zinc-400"
            }`}
          >
            收入
          </button>
        </div>

        {/* Amount */}
        <div className="mb-3">
          <input
            type="number"
            inputMode="decimal"
            placeholder="金额"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            autoFocus
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-2xl font-bold text-white text-center focus:outline-none focus:border-violet-500 placeholder-zinc-600"
          />
        </div>

        {/* Payee */}
        <input
          type="text"
          placeholder="收款方/描述 (可选)"
          value={payee}
          onChange={(e) => setPayee(e.target.value)}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-300 mb-3 focus:outline-none focus:border-violet-500 placeholder-zinc-600"
        />

        {/* Category + Account row */}
        <div className="grid grid-cols-2 gap-3 mb-3">
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-300 focus:outline-none focus:border-violet-500"
          >
            <option value="">选择分类</option>
            {filteredCategories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <select
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-300 focus:outline-none focus:border-violet-500"
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>

        {/* Date */}
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-300 mb-4 focus:outline-none focus:border-violet-500"
        />

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={!amount || !categoryId || saving}
          className={`w-full py-3 rounded-lg text-sm font-medium transition-colors ${
            amount && categoryId && !saving
              ? type === "expense"
                ? "bg-red-600 hover:bg-red-500 text-white"
                : "bg-emerald-600 hover:bg-emerald-500 text-white"
              : "bg-white/5 text-zinc-600 cursor-not-allowed"
          }`}
        >
          {saving ? "保存中..." : type === "expense" ? "记一笔支出" : "记一笔收入"}
        </button>
      </div>
    </div>
  );
}
