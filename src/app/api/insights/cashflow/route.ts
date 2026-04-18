import { NextResponse } from "next/server";
import { getCashflow, getActualCashflow } from "@/lib/insights";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const monthsParam = searchParams.get("months");

    // If from/to provided, use actual transaction-based cashflow
    if (from && to) {
      const result = getActualCashflow(from, to);
      return NextResponse.json(result);
    }

    // Otherwise use projected cashflow (backward compat)
    const months = monthsParam ? parseInt(monthsParam, 10) : 6;

    if (isNaN(months) || months < 0) {
      return NextResponse.json(
        { error: "months must be a non-negative integer" },
        { status: 400 }
      );
    }

    const result = getCashflow(months);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to compute cashflow projection" },
      { status: 500 }
    );
  }
}
