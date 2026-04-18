"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";

interface TrendPoint {
  month: string;
  netWorth: number;
  income: number;
  expenses: number;
}

interface NetWorthTrendProps {
  data: TrendPoint[];
}

function formatMoney(n: number): string {
  if (Math.abs(n) >= 10000) return `¥${(n / 10000).toFixed(1)}万`;
  return `¥${n.toLocaleString("zh-CN", { maximumFractionDigits: 0 })}`;
}

export function NetWorthTrend({ data }: NetWorthTrendProps) {
  if (data.length === 0) return null;

  const latest = data[data.length - 1];
  const oldest = data[0];
  const change = latest.netWorth - oldest.netWorth;
  const changePositive = change >= 0;

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-white">净资产趋势</h2>
        <div className="text-right">
          <span className={`text-sm font-mono ${changePositive ? "text-emerald-400" : "text-red-400"}`}>
            {changePositive ? "+" : ""}{formatMoney(change)}
          </span>
          <span className="text-xs text-zinc-500 ml-1">
            vs {oldest.month.slice(5)}月
          </span>
        </div>
      </div>
      <div className="h-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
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
              formatter={(value) => [formatMoney(Number(value)), "净资产"]}
            />
            <ReferenceLine y={0} stroke="rgba(255,255,255,0.1)" strokeDasharray="3 3" />
            <Area
              type="monotone"
              dataKey="netWorth"
              stroke="#8b5cf6"
              fill="url(#netWorthGradient)"
              strokeWidth={2}
              animationDuration={600}
            />
            <defs>
              <linearGradient id="netWorthGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(139,92,246,0.3)" />
                <stop offset="100%" stopColor="rgba(139,92,246,0)" />
              </linearGradient>
            </defs>
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
