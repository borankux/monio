import { NextResponse } from "next/server";
import { getDailyIncomeExpenses, getDailyBudgets, computeAndStoreDailyBudget } from "@/lib/insights";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    if (!from || !to) {
      return NextResponse.json(
        { error: "from and to query parameters are required (YYYY-MM-DD)" },
        { status: 400 }
      );
    }

    // Ensure today's budget is computed before fetching
    const today = new Date().toISOString().slice(0, 10);
    if (from <= today && to >= today) {
      computeAndStoreDailyBudget();
    }

    const [daily, budgets] = [
      getDailyIncomeExpenses(from, to),
      getDailyBudgets(from, to),
    ];

    // Build a map of date -> allowance for quick lookup
    const budgetMap = new Map(budgets.map((b) => [b.date, b.allowance]));

    // Merge: add allowance to each daily entry
    const result = daily.map((d) => ({
      ...d,
      allowance: budgetMap.get(d.date) ?? null,
    }));

    // Also include today's budget info if computed
    const todayBudget = budgets.find((b) => b.date === today);

    return NextResponse.json({
      daily: result,
      todayBudget: todayBudget ?? null,
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to compute daily income/expenses" },
      { status: 500 }
    );
  }
}
