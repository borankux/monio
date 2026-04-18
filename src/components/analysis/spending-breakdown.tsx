"use client";

import { useState, useMemo } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

interface SpendingEntry {
  categoryId: number | null;
  categoryName: string;
  total: number;
  count: number;
}

interface SpendingBreakdownProps {
  data: SpendingEntry[];
}

const COLORS = [
  "#6366f1", "#8b5cf6", "#06b6d4", "#10b981", "#f59e0b",
  "#ef4444", "#ec4899", "#14b8a6", "#f97316", "#84cc16",
];

function formatMoney(n: number): string {
  return "¥" + n.toLocaleString("zh-CN", { maximumFractionDigits: 0 });
}

export function SpendingBreakdown({ data }: SpendingBreakdownProps) {
  const [hiddenIds, setHiddenIds] = useState<Set<number | null>>(new Set());

  // Sort data by total descending
  const sortedData = useMemo(
    () => [...data].sort((a, b) => b.total - a.total),
    [data]
  );

  const visibleData = useMemo(
    () => sortedData.filter((e) => !hiddenIds.has(e.categoryId)),
    [sortedData, hiddenIds]
  );

  const total = visibleData.reduce((s, e) => s + e.total, 0);

  const toggleCategory = (id: number | null) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="glass-card p-6">
      <h2 className="text-lg font-semibold text-white mb-4">消费分布</h2>
      {sortedData.length === 0 ? (
        <p className="text-sm text-zinc-500">暂无消费数据</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={visibleData}
                  dataKey="total"
                  nameKey="categoryName"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  animationDuration={400}
                >
                  {visibleData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(24,24,27,0.95)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: "8px",
                    color: "#fff",
                  }}
                  formatter={(value) => formatMoney(Number(value))}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2">
            {sortedData.map((entry, i) => {
              const isHidden = hiddenIds.has(entry.categoryId);
              const colorIdx = visibleData.indexOf(entry);
              const color = colorIdx >= 0 ? COLORS[colorIdx % COLORS.length] : COLORS[i % COLORS.length];
              return (
                <button
                  key={entry.categoryId ?? i}
                  onClick={() => toggleCategory(entry.categoryId)}
                  className={`flex items-center gap-2 text-sm w-full text-left rounded-lg px-1 py-0.5 transition-opacity ${
                    isHidden ? "opacity-30" : "opacity-100 hover:bg-white/5"
                  }`}
                >
                  <div
                    className="w-3 h-3 rounded-sm flex-shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <span className="text-zinc-300 flex-1 truncate">{entry.categoryName}</span>
                  <span className="text-zinc-400 font-mono text-xs">
                    {formatMoney(entry.total)}
                  </span>
                  <span className="text-zinc-500 text-xs w-10 text-right">
                    {total > 0 && !isHidden ? ((entry.total / total) * 100).toFixed(0) : 0}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
