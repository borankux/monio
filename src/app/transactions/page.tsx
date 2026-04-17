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
}

function formatMoney(amount: number): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amount >= 0 ? `+¥${formatted}` : `-¥${formatted}`;
}

const PAGE_SIZE = 50;

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await searchParams;
  const page = Number(params.page ?? "1");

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

  const totalPages = Math.ceil(transactions.length / PAGE_SIZE);
  const displayed = transactions.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="flex flex-col" style={{ height: "calc(100vh - 7.5rem)" }}>
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <h1 className="text-2xl font-bold text-white">交易记录</h1>
        <span className="text-sm text-zinc-500">
          共 {transactions.length} 条
        </span>
      </div>

      {error && (
        <div className="glass-card p-6 text-center border-red-500/20">
          <p className="text-red-400">{error}</p>
        </div>
      )}

      {!error && displayed.length > 0 && (
        <div className="glass-card overflow-hidden flex-1 flex flex-col min-h-0">
          <div className="overflow-auto flex-1">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10" style={{ background: "rgba(255,255,255,0.05)", backdropFilter: "blur(20px)" }}>
                <tr className="border-b border-white/5 text-left">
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
                    className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors"
                  >
                    <td className="px-4 py-3 text-zinc-300 font-mono text-xs whitespace-nowrap">
                      {tx.date}
                    </td>
                    <td className="px-4 py-3 text-zinc-200 max-w-[200px] truncate">
                      {tx.description || "-"}
                    </td>
                    <td className="px-4 py-3 text-zinc-400 max-w-[150px] truncate">
                      {tx.payee || "-"}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono whitespace-nowrap ${
                        tx.amount >= 0 ? "text-emerald-400" : "text-red-400"
                      }`}
                    >
                      {formatMoney(tx.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-white/5 flex items-center justify-center gap-2 flex-shrink-0">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Link
                  key={p}
                  href={`/transactions?page=${p}`}
                  className={`px-3 py-1 text-sm rounded-lg transition-colors ${
                    p === page
                      ? "bg-white/10 text-white"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {p}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
