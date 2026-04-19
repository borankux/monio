"use client";

import {
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
  Legend,
} from "recharts";

interface DailyChartProps {
  data: { date: string; income: number; expenses: number; allowance: number | null }[];
  selectedDate: string | null;
  onSelectDate: (date: string) => void;
}

export function DailyChart({ data, selectedDate, onSelectDate }: DailyChartProps) {
  // Use the latest available allowance as the reference line value
  const allowanceValue = (() => {
    // Walk backwards to find the most recent allowance
    for (let i = data.length - 1; i >= 0; i--) {
      if (data[i].allowance !== null) return data[i].allowance;
    }
    return null;
  })();

  if (data.length === 0) {
    return (
      <div className="glass-card p-12 text-center text-zinc-500">
        该日期范围内没有交易记录
      </div>
    );
  }

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-white">每日收支</h2>
        {allowanceValue !== null && (
          <div className="flex items-center gap-2 text-sm">
            <span className="inline-block w-4 h-0.5 bg-violet-400" />
            <span className="text-zinc-400">
              每日预算 ¥{allowanceValue.toLocaleString("zh-CN", { maximumFractionDigits: 0 })}
            </span>
          </div>
        )}
      </div>
      <div className="h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} onClick={(e: any) => {
            if (e?.activePayload?.[0]?.payload?.date) {
              onSelectDate(e.activePayload[0].payload.date);
            }
          }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis
              dataKey="date"
              tick={{ fill: "#71717a", fontSize: 11 }}
              tickFormatter={(v: string) => v.slice(8)}
            />
            <YAxis
              tick={{ fill: "#71717a", fontSize: 11 }}
              tickFormatter={(v: number) => `¥${v.toLocaleString("zh-CN", { maximumFractionDigits: 0 })}`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "rgba(24,24,27,0.95)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: "8px",
                color: "#fff",
              }}
              formatter={(value: any, name: any) => [
                `¥${Number(value).toLocaleString("zh-CN", { maximumFractionDigits: 2 })}`,
                name === "income" ? "收入" : name === "expenses" ? "支出" : name,
              ]}
              labelFormatter={(label: any) => String(label)}
            />
            <Legend
              formatter={(value: string) => {
                if (value === "income") return "收入";
                if (value === "expenses") return "支出";
                return value;
              }}
              wrapperStyle={{ fontSize: 12, color: "#a1a1aa" }}
            />
            {allowanceValue !== null && (
              <ReferenceLine
                y={allowanceValue}
                stroke="#8b5cf6"
                strokeDasharray="6 4"
                strokeWidth={1.5}
              />
            )}
            <Bar
              dataKey="expenses"
              fill="#ef4444"
              radius={[4, 4, 0, 0]}
              barSize={16}
              animationDuration={400}
              cursor="pointer"
            >
              {data.map((entry) => (
                <Cell
                  key={entry.date}
                  fill={entry.date === selectedDate ? "#f87171" : "#ef4444"}
                  opacity={selectedDate && entry.date !== selectedDate ? 0.5 : 1}
                />
              ))}
            </Bar>
            <Bar
              dataKey="income"
              fill="#10b981"
              radius={[4, 4, 0, 0]}
              barSize={16}
              animationDuration={400}
              cursor="pointer"
            >
              {data.map((entry) => (
                <Cell
                  key={entry.date}
                  fill={entry.date === selectedDate ? "#34d399" : "#10b981"}
                  opacity={selectedDate && entry.date !== selectedDate ? 0.5 : 1}
                />
              ))}
            </Bar>
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
