"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface IncomeExpensesProps {
  data: { month: string; income: number; expenses: number }[];
}

export function IncomeExpensesChart({ data }: IncomeExpensesProps) {
  const netData = data.map((d) => ({
    ...d,
    net: d.income - d.expenses,
  }));

  return (
    <div className="glass-card p-6">
      <h2 className="text-lg font-semibold text-white mb-4">收入 vs 支出</h2>
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={netData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis
              dataKey="month"
              tick={{ fill: "#71717a", fontSize: 11 }}
              tickFormatter={(v: string) => v.slice(5)}
            />
            <YAxis
              tick={{ fill: "#71717a", fontSize: 11 }}
              tickFormatter={(v: number) => `¥${(v / 10000).toFixed(1)}万`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "rgba(24,24,27,0.95)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: "8px",
                color: "#fff",
              }}
              formatter={(value, name) => [
                `¥${Number(value).toLocaleString("zh-CN", { maximumFractionDigits: 0 })}`,
                name === "income" ? "收入" : name === "expenses" ? "支出" : "结余",
              ]}
            />
            <Bar dataKey="income" fill="#10b981" radius={[4, 4, 0, 0]} barSize={20} animationDuration={400} />
            <Bar dataKey="expenses" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={20} animationDuration={400} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
