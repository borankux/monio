"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

interface Transaction {
  id: number;
  accountId: number;
  categoryId: number | null;
  amount: number;
  type: "income" | "expense" | "transfer";
  description: string | null;
  payee: string | null;
  date: string;
  source: string;
}

interface Category {
  id: number;
  name: string;
  type: string;
}

function formatMoney(amount: number): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amount >= 0 ? `+¥${formatted}` : `-¥${formatted}`;
}

const PAGE_SIZE = 50;

const TYPE_OPTIONS = [
  { key: "", label: "全部" },
  { key: "income", label: "收入" },
  { key: "expense", label: "支出" },
  { key: "transfer", label: "转账" },
];

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  // Filters
  const [typeFilter, setTypeFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [fromMonth, setFromMonth] = useState("");
  const [toMonth, setToMonth] = useState("");
  const [search, setSearch] = useState("");

  // Load categories once
  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((data) => Array.isArray(data) ? setCategories(data) : setCategories([]))
      .catch(() => {});
  }, []);

  const buildUrl = useCallback(() => {
    const params = new URLSearchParams();
    if (typeFilter) params.set("type", typeFilter);
    if (categoryFilter) params.set("categoryId", categoryFilter);
    if (fromMonth) params.set("dateFrom", `${fromMonth}-01`);
    if (toMonth) {
      const [y, m] = toMonth.split("-").map(Number);
      const lastDay = new Date(y, m, 0).getDate();
      params.set("dateTo", `${toMonth}-${lastDay}`);
    }
    if (search) params.set("search", search);
    return `/api/transactions?${params.toString()}`;
  }, [typeFilter, categoryFilter, fromMonth, toMonth, search]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(buildUrl());
      if (!res.ok) throw new Error(`API returned ${res.status}`);
      const data = await res.json();
      setTransactions(Array.isArray(data) ? data : data.transactions ?? []);
      setPage(1);
    } catch {
      setTransactions([]);
    }
    setLoading(false);
  }, [buildUrl]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const totalPages = Math.ceil(transactions.length / PAGE_SIZE);
  const displayed = transactions.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="flex flex-col" style={{ height: "calc(100vh - 7.5rem)" }}>
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <h1 className="text-2xl font-bold text-white">交易记录</h1>
        <span className="text-sm text-zinc-500">
          共 {transactions.length} 条
        </span>
      </div>

      {/* Filter bar */}
      <div className="glass-card px-4 py-3 mb-4 flex flex-wrap items-center gap-3 flex-shrink-0">
        {/* Type pills */}
        <div className="flex items-center gap-1.5">
          {TYPE_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              onClick={() => setTypeFilter(opt.key)}
              className={`px-2.5 py-1 text-xs rounded-lg transition-colors ${
                typeFilter === opt.key
                  ? "bg-violet-600 text-white"
                  : "bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="h-5 w-px bg-white/10" />

        {/* Category dropdown */}
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-xs text-zinc-300 focus:outline-none focus:border-violet-500"
        >
          <option value="">全部分类</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>

        <div className="h-5 w-px bg-white/10" />

        {/* Date range */}
        <div className="flex items-center gap-2 text-xs">
          <span className="text-zinc-500">从</span>
          <input
            type="month"
            value={fromMonth}
            onChange={(e) => setFromMonth(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-zinc-300 text-xs focus:outline-none focus:border-violet-500"
          />
          <span className="text-zinc-500">到</span>
          <input
            type="month"
            value={toMonth}
            onChange={(e) => setToMonth(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-zinc-300 text-xs focus:outline-none focus:border-violet-500"
          />
        </div>

        <div className="h-5 w-px bg-white/10" />

        {/* Search */}
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="搜索收款方/描述..."
          className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-xs text-zinc-300 w-40 focus:outline-none focus:border-violet-500 placeholder-zinc-600"
        />
      </div>

      {loading ? (
        <div className="glass-card p-12 text-center text-zinc-500">加载中...</div>
      ) : displayed.length > 0 ? (
        <div className="glass-card overflow-hidden flex-1 flex flex-col min-h-0">
          <div className="overflow-auto flex-1">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10" style={{ background: "rgba(255,255,255,0.05)", backdropFilter: "blur(20px)" }}>
                <tr className="border-b border-white/5 text-left">
                  <th className="px-4 py-3 text-zinc-400 font-medium">日期</th>
                  <th className="px-4 py-3 text-zinc-400 font-medium">描述</th>
                  <th className="px-4 py-3 text-zinc-400 font-medium">收款方</th>
                  <th className="px-4 py-3 text-zinc-400 font-medium text-right">金额</th>
                </tr>
              </thead>
              <tbody>
                {displayed.map((tx) => (
                  <tr
                    key={tx.id}
                    className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors"
                  >
                    <td className="px-4 py-3 text-zinc-300 font-mono text-xs whitespace-nowrap">
                      {tx.date}
                    </td>
                    <td className="px-4 py-3 text-zinc-200 max-w-[200px] truncate">
                      {tx.description || "-"}
                    </td>
                    <td className="px-4 py-3 text-zinc-400 max-w-[150px] truncate">
                      {tx.payee || "-"}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono whitespace-nowrap ${
                        tx.amount >= 0 ? "text-emerald-400" : "text-red-400"
                      }`}
                    >
                      {formatMoney(tx.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-white/5 flex items-center justify-center gap-2 flex-shrink-0">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`px-3 py-1 text-sm rounded-lg transition-colors ${
                    p === page
                      ? "bg-white/10 text-white"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="glass-card p-12 text-center text-zinc-500">
          没有匹配的交易记录
        </div>
      )}
    </div>
  );
}
