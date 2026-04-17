import { NextResponse } from "next/server";
import { getCashflow } from "@/lib/insights";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const monthsParam = searchParams.get("months");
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
