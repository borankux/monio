import { NextResponse } from "next/server";
import { createRecurring, listRecurring } from "@/lib/recurring";

export async function GET() {
  try {
    const items = listRecurring();
    return NextResponse.json(items);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to list recurring items" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.description || body.amount === undefined || !body.accountId || !body.frequency || !body.nextDate || !body.type) {
      return NextResponse.json(
        { error: "description, amount, accountId, frequency, nextDate, and type are required" },
        { status: 400 }
      );
    }
    const item = createRecurring(body);
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create recurring item" },
      { status: 500 }
    );
  }
}
