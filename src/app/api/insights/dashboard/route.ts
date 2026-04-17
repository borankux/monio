import { NextResponse } from "next/server";
import { getNetWorth, getDaysToPayday, getFreedomDay, getHealthScore } from "@/lib/insights";

export async function GET() {
  try {
    const [netWorth, daysToPayday, freedomDay, healthScore] = await Promise.all([
      Promise.resolve(getNetWorth()),
      Promise.resolve(getDaysToPayday()),
      Promise.resolve(getFreedomDay()),
      Promise.resolve(getHealthScore()),
    ]);

    return NextResponse.json({ netWorth, daysToPayday, freedomDay, healthScore });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to compute dashboard insights" },
      { status: 500 }
    );
  }
}
