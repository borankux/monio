"use client";

import { useState, useEffect } from "react";

interface Account {
  id: number;
  name: string;
  type: string;
  balance: number;
  creditLimit: number | null;
  icon: string | null;
  color: string | null;
  isActive: boolean;
  notes: string | null;
}

const typeLabels: Record<string, string> = {
  checking: "储蓄卡",
  savings: "储蓄账户",
  credit: "信用卡",
  credit_card: "信用卡",
  cash: "现金",
  digital: "电子钱包",
  wallet: "钱包",
  investment: "投资",
};

const typeIcons: Record<string, string> = {
  checking: "🏦",
  savings: "🏦",
  credit: "💳",
  credit_card: "💳",
  cash: "💵",
  digital: "📱",
  wallet: "👛",
  investment: "📈",
};

function formatMoney(n: number): string {
  return "¥" + n.toLocaleString("zh-CN", { minimumFractionDigits: 2 });
}

export default function WalletPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/accounts")
      .then((r) => r.json())
      .then((data) => {
        setAccounts(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);
  const creditCards = accounts.filter((a) => a.type === "credit" || a.type === "credit_card");
  const totalCreditUsed = creditCards.reduce((sum, a) => sum + a.balance, 0);
  const totalCreditLimit = creditCards.reduce((sum, a) => sum + (a.creditLimit ?? 0), 0);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">钱包</h1>

      {loading ? (
        <div className="glass-card p-12 text-center text-zinc-500">加载中...</div>
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-4">
            <div className="glass-card p-4">
              <p className="text-xs text-zinc-500 mb-1">总余额</p>
              <p className="text-xl font-bold text-white font-mono">
                {formatMoney(totalBalance)}
              </p>
              <p className="text-xs text-zinc-500 mt-1">{accounts.length} 个账户</p>
            </div>
            {creditCards.length > 0 && (
              <div className="glass-card p-4">
                <p className="text-xs text-zinc-500 mb-1">信用卡已用</p>
                <p className="text-xl font-bold text-red-400 font-mono">
                  {formatMoney(totalCreditUsed)}
                </p>
                <p className="text-xs text-zinc-500 mt-1">
                  额度 {formatMoney(totalCreditLimit)} · 可用 {formatMoney(totalCreditLimit - totalCreditUsed)}
                </p>
              </div>
            )}
          </div>

          {/* Account list */}
          <div className="space-y-3">
            {accounts.map((account) => {
              const isCredit = account.type === "credit" || account.type === "credit_card";
              const icon = typeIcons[account.type] ?? "💰";

              return (
                <div key={account.id} className="glass-card p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{icon}</span>
                      <div>
                        <p className="text-sm font-medium text-white">{account.name}</p>
                        <p className="text-xs text-zinc-500">
                          {typeLabels[account.type] ?? account.type}
                          {account.notes && ` · ${account.notes}`}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-lg font-bold font-mono ${
                        isCredit
                          ? account.balance > 0 ? "text-red-400" : "text-zinc-400"
                          : account.balance >= 0 ? "text-emerald-400" : "text-red-400"
                      }`}>
                        {formatMoney(account.balance)}
                      </p>
                      {isCredit && account.creditLimit !== null && (
                        <div className="mt-1">
                          <div className="h-1 w-20 bg-white/5 rounded-full overflow-hidden ml-auto">
                            <div
                              className="h-full rounded-full bg-red-500/50"
                              style={{
                                width: `${Math.min((account.balance / account.creditLimit) * 100, 100)}%`,
                              }}
                            />
                          </div>
                          <p className="text-[10px] text-zinc-600 mt-0.5">
                            额度 {formatMoney(account.creditLimit)}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
