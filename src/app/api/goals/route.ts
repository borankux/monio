import { NextResponse } from "next/server";
import { createGoal, listGoals } from "@/lib/goals";

export async function GET() {
  try {
    const items = listGoals();
    return NextResponse.json(items);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to list goals" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.name || body.targetAmount === undefined) {
      return NextResponse.json(
        { error: "name and targetAmount are required" },
        { status: 400 }
      );
    }
    const item = createGoal(body);
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create goal" },
      { status: 500 }
    );
  }
}
