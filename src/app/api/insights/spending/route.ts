import { NextResponse } from "next/server";
import { getSpendingBreakdown } from "@/lib/insights";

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

    const result = getSpendingBreakdown(from, to);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to compute spending breakdown" },
      { status: 500 }
    );
  }
}
