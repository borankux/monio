import { NextResponse } from "next/server";
import { getHealthScore } from "@/lib/insights";

export async function GET() {
  try {
    const result = getHealthScore();
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to compute health score" },
      { status: 500 }
    );
  }
}
