import Link from "next/link";

interface Transaction {
  id: number;
  accountId: number;
  categoryId: number | null;
  amount: number;
  type: "income" | "expense" | "transfer";
  description: string | null;
  payee: string | null;
  date: string;
  source: string;
  transferPairId: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

function formatMoney(amount: number): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amount >= 0 ? `+¥${formatted}` : `-¥${formatted}`;
}

function formatDate(dateStr: string): string {
  return dateStr;
}

export default async function TransactionsPage() {
  let transactions: Transaction[] = [];
  let error: string | null = null;

  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/transactions`, {
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`API returned ${res.status}`);
    const data = await res.json();
    transactions = Array.isArray(data) ? data : data.transactions ?? [];
  } catch (e) {
    error = e instanceof Error ? e.message : "Failed to load transactions";
  }

  const displayed = transactions.slice(0, 50);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">交易记录</h1>
        <Link
          href="/"
          className="text-sm text-zinc-400 hover:text-white transition-colors"
        >
          &larr; 返回首页
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-red-800 bg-red-950 p-6 text-center">
          <p className="text-red-400 text-lg mb-2">加载失败</p>
          <p className="text-zinc-500 text-sm">{error}</p>
        </div>
      )}

      {!error && displayed.length === 0 && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-8 text-center">
          <p className="text-zinc-500">暂无交易记录</p>
        </div>
      )}

      {!error && displayed.length > 0 && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-800 text-left">
                  <th className="px-4 py-3 text-zinc-400 font-medium">日期</th>
                  <th className="px-4 py-3 text-zinc-400 font-medium">描述</th>
                  <th className="px-4 py-3 text-zinc-400 font-medium">收款方</th>
                  <th className="px-4 py-3 text-zinc-400 font-medium text-right">金额</th>
                </tr>
              </thead>
              <tbody>
                {displayed.map((tx) => (
                  <tr
                    key={tx.id}
                    className="border-b border-zinc-800 last:border-0 hover:bg-zinc-800/50 transition-colors"
                  >
                    <td className="px-4 py-3 text-zinc-300 font-mono text-xs whitespace-nowrap">
                      {formatDate(tx.date)}
                    </td>
                    <td className="px-4 py-3 text-zinc-200 max-w-[200px] truncate">
                      {tx.description || "-"}
                    </td>
                    <td className="px-4 py-3 text-zinc-400 max-w-[150px] truncate">
                      {tx.payee || "-"}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono whitespace-nowrap ${
                        tx.amount >= 0 ? "text-green-400" : "text-red-400"
                      }`}
                    >
                      {formatMoney(tx.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {transactions.length > 50 && (
            <div className="px-4 py-3 border-t border-zinc-800 text-center">
              <p className="text-xs text-zinc-500">
                显示最近 50 条，共 {transactions.length} 条记录
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
