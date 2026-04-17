import { NextResponse } from "next/server";
import { getNetWorth, getDaysToPayday, getFreedomDay } from "@/lib/insights";

export async function GET() {
  try {
    const [netWorth, daysToPayday, freedomDay] = await Promise.all([
      Promise.resolve(getNetWorth()),
      Promise.resolve(getDaysToPayday()),
      Promise.resolve(getFreedomDay()),
    ]);

    return NextResponse.json({ netWorth, daysToPayday, freedomDay });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to compute dashboard insights" },
      { status: 500 }
    );
  }
}
