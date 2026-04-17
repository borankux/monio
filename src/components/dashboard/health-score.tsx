"use client";

interface HealthScoreProps {
  score: number;
  status: "danger" | "warning" | "ok" | "great";
}

const statusLabels: Record<string, string> = {
  danger: "需要改善",
  warning: "需要关注",
  ok: "基本健康",
  great: "稳步改善中",
};

const statusColors: Record<string, string> = {
  danger: "#ef4444",
  warning: "#f59e0b",
  ok: "#3b82f6",
  great: "#10b981",
};

export function HealthScore({ score, status }: HealthScoreProps) {
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 100) * circumference;
  const color = statusColors[status];

  return (
    <div className="glass-card p-5 flex items-center gap-4">
      <div className="relative flex-shrink-0">
        <svg width="140" height="140" viewBox="0 0 140 140">
          {/* Background circle */}
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.05)"
            strokeWidth="10"
          />
          {/* Progress arc */}
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference - progress}
            transform="rotate(-90 70 70)"
            style={{ transition: "stroke-dashoffset 1s ease-out" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold text-white">{score}</span>
          <span className="text-[10px] text-zinc-400">/ 100</span>
        </div>
      </div>
      <div>
        <p className="text-xs text-zinc-400 uppercase tracking-wider mb-1">
          财务健康
        </p>
        <p className="text-sm font-medium" style={{ color }}>
          {statusLabels[status]}
        </p>
      </div>
    </div>
  );
}
