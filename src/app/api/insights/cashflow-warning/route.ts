import { NextResponse } from "next/server";
import { getCashflowWarning } from "@/lib/insights";

export async function GET() {
  try {
    const result = getCashflowWarning();
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to compute cashflow warning" },
      { status: 500 }
    );
  }
}
