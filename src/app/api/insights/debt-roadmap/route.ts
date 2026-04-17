import { NextResponse } from "next/server";
import { getDebtRoadmap } from "@/lib/insights";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const strategy = (searchParams.get("strategy") as "snowball" | "avalanche") ?? "avalanche";
    const result = getDebtRoadmap(strategy);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to compute debt roadmap" },
      { status: 500 }
    );
  }
}
