import { NextResponse } from "next/server";
import { getFreedomDay } from "@/lib/insights";

export async function GET() {
  try {
    const result = getFreedomDay();
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to compute freedom day" },
      { status: 500 }
    );
  }
}
