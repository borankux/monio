"use client";

interface DebtProgressProps {
  name: string;
  remaining: number;
  totalAmount: number;
  monthlyPayment: number;
  interestRate: number | null;
  monthsLeft: number;
  payoffDate: string;
}

function formatMoney(n: number): string {
  return "¥" + n.toLocaleString("zh-CN", { maximumFractionDigits: 0 });
}

function progressColor(interestRate: number | null): string {
  if (interestRate === null || interestRate === 0) return "bg-blue-500";
  if (interestRate >= 15) return "bg-red-500";
  if (interestRate >= 8) return "bg-amber-500";
  return "bg-emerald-500";
}

export function DebtProgress({
  name,
  remaining,
  totalAmount,
  monthlyPayment,
  interestRate,
  monthsLeft,
  payoffDate,
}: DebtProgressProps) {
  const progress = totalAmount > 0 ? ((totalAmount - remaining) / totalAmount) * 100 : 0;

  return (
    <div className="py-3">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-sm text-white font-medium">{name}</span>
        <span className="text-xs text-zinc-400">
          {formatMoney(remaining)} / {formatMoney(totalAmount)}
        </span>
      </div>
      <div className="h-2 bg-white/5 rounded-full overflow-hidden mb-1.5">
        <div
          className={`h-full rounded-full ${progressColor(interestRate)} transition-all`}
          style={{ width: `${Math.min(progress, 100)}%` }}
        />
      </div>
      <div className="flex items-center justify-between text-[11px] text-zinc-500">
        <span>月还 {formatMoney(monthlyPayment)}</span>
        <span>
          {monthsLeft >= 999
            ? "需设定还款计划"
            : `${monthsLeft}个月后还清 · ${payoffDate}`}
        </span>
      </div>
    </div>
  );
}
