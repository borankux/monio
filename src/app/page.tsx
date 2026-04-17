import Link from "next/link";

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
}

function formatMoney(amount: number): string {
  return "¥" + amount.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default async function DashboardPage() {
  let data: DashboardData | null = null;
  let error: string | null = null;

  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/insights/dashboard`, {
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`API returned ${res.status}`);
    data = await res.json();
  } catch (e) {
    error = e instanceof Error ? e.message : "Failed to load dashboard data";
  }

  if (error || !data) {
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

  const { netWorth, daysToPayday, freedomDay } = data;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-white">财务概览</h1>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Net Worth Card */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
          <p className="text-sm text-zinc-400 mb-1">净资产</p>
          <p className="text-3xl font-bold text-white">
            {formatMoney(netWorth.netWorth)}
          </p>
          <p className="text-xs text-zinc-500 mt-2">
            虚拟财富 {formatMoney(netWorth.virtualWealth)}
          </p>
        </div>

        {/* Days to Payday Card */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
          <p className="text-sm text-zinc-400 mb-1">距发薪日</p>
          <p className="text-3xl font-bold text-white">
            {daysToPayday.daysToPayday}
            <span className="text-lg text-zinc-400 ml-1">天</span>
          </p>
          <p className="text-xs text-zinc-500 mt-2">
            每日可花 {formatMoney(daysToPayday.maxDailySpend)}
          </p>
        </div>

        {/* Freedom Day Card */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
          <p className="text-sm text-zinc-400 mb-1">自由日</p>
          <p className="text-3xl font-bold text-white">
            {freedomDay.debts.length === 0
              ? "已自由"
              : freedomDay.freedomDate}
          </p>
          <p className="text-xs text-zinc-500 mt-2">
            {freedomDay.debts.length === 0
              ? "没有负债"
              : `${freedomDay.debts.length} 笔负债待还`}
          </p>
        </div>
      </div>

      {/* Accounts Breakdown */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
        <h2 className="text-lg font-semibold text-white mb-4">账户明细</h2>
        {netWorth.accounts.length === 0 ? (
          <p className="text-zinc-500 text-sm">暂无账户</p>
        ) : (
          <div className="space-y-2">
            {netWorth.accounts.map((account) => (
              <div
                key={account.id}
                className="flex items-center justify-between py-2 border-b border-zinc-800 last:border-0"
              >
                <div>
                  <span className="text-sm text-white">{account.name}</span>
                  <span className="text-xs text-zinc-500 ml-2">
                    ({account.type})
                  </span>
                </div>
                <span
                  className={`text-sm font-mono ${
                    account.balance >= 0 ? "text-green-400" : "text-red-400"
                  }`}
                >
                  {formatMoney(account.balance)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Debts Breakdown */}
      {freedomDay.debts.length > 0 && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
          <h2 className="text-lg font-semibold text-white mb-4">负债明细</h2>
          <div className="space-y-2">
            {freedomDay.debts.map((debt, i) => (
              <div
                key={i}
                className="flex items-center justify-between py-2 border-b border-zinc-800 last:border-0"
              >
                <div>
                  <span className="text-sm text-white">{debt.name}</span>
                  <span className="text-xs text-zinc-500 ml-2">
                    {debt.monthsLeft >= 999
                      ? "无法还清"
                      : `剩余 ${debt.monthsLeft} 个月`}
                  </span>
                </div>
                <span className="text-sm font-mono text-red-400">
                  {formatMoney(debt.remaining)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="text-center">
        <Link
          href="/transactions"
          className="text-sm text-zinc-400 hover:text-white transition-colors"
        >
          查看全部交易记录 &rarr;
        </Link>
      </div>
    </div>
  );
}
