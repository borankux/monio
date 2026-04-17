import { SpendingBreakdown } from "@/components/analysis/spending-breakdown";
import { MonthlyTrends } from "@/components/analysis/monthly-trends";
import { IncomeExpensesChart } from "@/components/analysis/income-expenses-chart";

function getDateRange(months: number) {
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth() - months, 1);
  return {
    from: from.toISOString().slice(0, 10),
    to: now.toISOString().slice(0, 10),
  };
}

export default async function AnalysisPage() {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

  const { from, to } = getDateRange(3);
  const [spendingRes, cashflowRes] = await Promise.all([
    fetch(`${baseUrl}/api/insights/spending?from=${from}&to=${to}`, { cache: "no-store" }),
    fetch(`${baseUrl}/api/insights/cashflow?months=6`, { cache: "no-store" }),
  ]);

  const spending = await spendingRes.json();
  const cashflow = await cashflowRes.json();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">消费分析</h1>

      <SpendingBreakdown data={spending} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <MonthlyTrends data={cashflow} />
        <IncomeExpensesChart data={cashflow} />
      </div>
    </div>
  );
}
