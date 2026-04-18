import { NextResponse } from "next/server";
import { getNetWorthTrend } from "@/lib/insights";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const months = searchParams.get("months");
    const result = getNetWorthTrend(months ? parseInt(months, 10) : 12);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to compute net worth trend" },
      { status: 500 }
    );
  }
}
