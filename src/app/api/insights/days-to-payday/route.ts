import { NextResponse } from "next/server";
import { getDaysToPayday } from "@/lib/insights";

export async function GET() {
  try {
    const result = getDaysToPayday();
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to compute days to payday" },
      { status: 500 }
    );
  }
}
