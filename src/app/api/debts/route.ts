import { NextResponse } from "next/server";
import { createDebt, listDebts } from "@/lib/debts";

export async function GET() {
  try {
    const items = listDebts();
    return NextResponse.json(items);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to list debts" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.name || !body.type || body.totalAmount === undefined || body.remaining === undefined || body.monthlyPayment === undefined || !body.startDate) {
      return NextResponse.json(
        { error: "name, type, totalAmount, remaining, monthlyPayment, and startDate are required" },
        { status: 400 }
      );
    }
    const item = createDebt(body);
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create debt" },
      { status: 500 }
    );
  }
}
