import { Wallet, Calendar, Banknote } from "lucide-react";
import { MetricCard } from "@/components/dashboard/metric-card";
import { HealthScore } from "@/components/dashboard/health-score";
import { DebtRoadmap } from "@/components/dashboard/debt-roadmap";
import { CashflowChart } from "@/components/dashboard/cashflow-chart";
import { PaymentCalendar } from "@/components/dashboard/payment-calendar";
import { CashflowWarning } from "@/components/dashboard/cashflow-warning";
import { NetWorthTrend } from "@/components/dashboard/net-worth-trend";
import { QuickEntry } from "@/components/dashboard/quick-entry";

function formatMoney(amount: number): string {
  return "¥" + amount.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatMoneyShort(amount: number): string {
  if (Math.abs(amount) >= 10000) return `¥${(amount / 10000).toFixed(1)}万`;
  return "¥" + amount.toLocaleString("zh-CN", { maximumFractionDigits: 0 });
}

interface DashboardData {
  netWorth: {
    netWorth: number;
    virtualWealth: number;
    accounts: { id: number; name: string; type: string; balance: number }[];
    debts: { id: number; name: string; remaining: number }[];
  };
  daysToPayday: {
    daysToPayday: number;
    nextPayDate: string;
    remainingBalance: number;
    maxDailySpend: number;
  };
  freedomDay: {
    freedomDate: string;
    debts: { name: string; remaining: number; monthsLeft: number; payoffDate: string }[];
  };
  healthScore: {
    score: number;
    status: "danger" | "warning" | "ok" | "great";
    debtRatio: number;
    savingsRate: number;
    cashRunway: number;
  };
}

export default async function DashboardPage() {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const [dashboardRes, cashflowRes, roadmapRes, trendRes] = await Promise.all([
      fetch(`${baseUrl}/api/insights/dashboard`, { cache: "no-store" }),
      fetch(`${baseUrl}/api/insights/cashflow?months=6`, { cache: "no-store" }),
      fetch(`${baseUrl}/api/insights/debt-roadmap?strategy=avalanche`, { cache: "no-store" }),
      fetch(`${baseUrl}/api/insights/net-worth-trend?months=12`, { cache: "no-store" }),
    ]);

    if (!dashboardRes.ok) throw new Error(`Dashboard API returned ${dashboardRes.status}`);
    const data: DashboardData = await dashboardRes.json();
    const cashflow = await cashflowRes.json();
    const roadmap = await roadmapRes.json();
    const trend = await trendRes.json();

    return (
      <div className="space-y-6">
        {/* Row 1: Health Score + Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <HealthScore score={data.healthScore.score} status={data.healthScore.status} />
          <MetricCard
            title="净资产"
            value={formatMoneyShort(data.netWorth.netWorth)}
            subtitle={`${data.netWorth.accounts.length} 个账户 · ${data.netWorth.debts.length} 笔负债`}
            icon={<Wallet className="w-5 h-5" />}
          />
          <MetricCard
            title="距发薪日"
            value={`${data.daysToPayday.daysToPayday} 天`}
            subtitle={`每日可花 ${formatMoney(data.daysToPayday.maxDailySpend)}`}
            icon={<Calendar className="w-5 h-5" />}
          />
          <MetricCard
            title="本月可用"
            value={formatMoneyShort(data.daysToPayday.remainingBalance)}
            subtitle={`下次发薪 ${data.daysToPayday.nextPayDate}`}
            icon={<Banknote className="w-5 h-5" />}
          />
        </div>

        {/* Row 2: Cashflow Warning + Net Worth Trend */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <CashflowWarning />
          <NetWorthTrend data={trend} />
        </div>

        {/* Row 3: Debt Roadmap (full width) */}
        <DebtRoadmap initialData={roadmap} />

        {/* Row 4: Cashflow (2/3) + Payment Calendar (1/3) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <CashflowChart data={cashflow} />
          </div>
          <div>
            <PaymentCalendar />
          </div>
        </div>

        {/* Quick Entry floating button */}
        <QuickEntry />
      </div>
    );
  } catch (e) {
    const error = e instanceof Error ? e.message : "Failed to load dashboard data";
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <p className="text-red-400 text-lg mb-2">加载失败</p>
          <p className="text-zinc-500 text-sm">{error || "未知错误"}</p>
          <p className="text-zinc-600 text-xs mt-4">
            请确保数据库已初始化，且开发服务器正在运行
          </p>
        </div>
      </div>
    );
  }
}
