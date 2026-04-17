"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Line,
  ComposedChart,
} from "recharts";

interface CashflowMonth {
  month: string;
  income: number;
  expenses: number;
  projectedBalance: number;
}

interface CashflowChartProps {
  data: CashflowMonth[];
}

function formatMoney(n: number): string {
  if (Math.abs(n) >= 10000) return `¥${(n / 10000).toFixed(1)}万`;
  return `¥${n.toLocaleString("zh-CN", { maximumFractionDigits: 0 })}`;
}

export function CashflowChart({ data }: CashflowChartProps) {
  return (
    <div className="glass-card p-6">
      <h2 className="text-lg font-semibold text-white mb-4">现金流</h2>
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis
              dataKey="month"
              tick={{ fill: "#71717a", fontSize: 11 }}
              tickFormatter={(v: string) => v.slice(5)}
            />
            <YAxis
              tick={{ fill: "#71717a", fontSize: 11 }}
              tickFormatter={formatMoney}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "rgba(24,24,27,0.95)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: "8px",
                color: "#fff",
              }}
              formatter={(value: number, name: string) => [
                formatMoney(value),
                name === "income" ? "收入" : name === "expenses" ? "支出" : "余额",
              ]}
            />
            <Legend
              formatter={(value: string) =>
                value === "income"
                  ? "收入"
                  : value === "expenses"
                  ? "支出"
                  : "余额"
              }
            />
            <Bar dataKey="income" fill="#10b981" radius={[4, 4, 0, 0]} barSize={24} />
            <Bar dataKey="expenses" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={24} />
            <Line
              type="monotone"
              dataKey="projectedBalance"
              stroke="#8b5cf6"
              strokeWidth={2}
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
