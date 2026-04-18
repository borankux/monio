import { NextResponse } from "next/server";
import { getRecurringInsights } from "@/lib/recurring-insights";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const from = searchParams.get("from") || "";
    const to = searchParams.get("to") || "";
    const result = getRecurringInsights(from, to);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to analyze recurring payments" },
      { status: 500 }
    );
  }
}
