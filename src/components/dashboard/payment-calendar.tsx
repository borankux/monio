"use client";

import { useEffect, useState } from "react";

interface CalendarPaymentItem {
  name: string;
  amount: number;
  type: "income" | "recurring" | "debt";
}

interface CalendarDay {
  date: string;
  items: CalendarPaymentItem[];
}

function formatMoney(n: number): string {
  return "¥" + n.toLocaleString("zh-CN", { maximumFractionDigits: 0 });
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function PaymentCalendar() {
  const [days, setDays] = useState<CalendarDay[]>([]);
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  useEffect(() => {
    fetch(`/api/insights/payment-calendar?month=${month}`)
      .then((r) => r.json())
      .then(setDays);
  }, [month]);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="glass-card p-6">
      <h2 className="text-lg font-semibold text-white mb-4">收支日历</h2>
      {days.length === 0 ? (
        <p className="text-sm text-zinc-500">本月暂无固定还款</p>
      ) : (
        <div className="space-y-2">
          {days.map((day) => {
            const isPast = day.date < today;
            const isUrgent = !isPast && day.date <= addDays(today, 3);
            const dotColor = isPast
              ? "bg-zinc-600"
              : isUrgent
              ? "bg-red-500"
              : "bg-emerald-500";

            return (
              <div key={day.date} className="flex gap-3 py-2">
                <div className="flex flex-col items-center">
                  <span className="text-lg font-bold text-white">
                    {parseInt(day.date.slice(8))}
                  </span>
                  <div className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                </div>
                <div className="flex-1 space-y-1">
                  {day.items.map((item, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className={isPast ? "text-zinc-500" : "text-zinc-300"}>
                        {item.type === "income" ? "💰 " : ""}{item.name}
                      </span>
                      <span
                        className={`text-xs font-mono ${
                          item.type === "income"
                            ? "text-emerald-400"
                            : isPast
                            ? "text-zinc-600"
                            : "text-zinc-400"
                        }`}
                      >
                        {item.type === "income" ? "+" : ""}{formatMoney(item.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
