import { NextResponse } from "next/server";
import { getNetWorth } from "@/lib/insights";

export async function GET() {
  try {
    const result = getNetWorth();
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to compute net worth" },
      { status: 500 }
    );
  }
}
