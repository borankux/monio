import { NextResponse } from "next/server";
import { createTransfer } from "@/lib/transactions";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (
      !body.fromAccountId ||
      !body.toAccountId ||
      !body.amount ||
      !body.date
    ) {
      return NextResponse.json(
        { error: "fromAccountId, toAccountId, amount, and date are required" },
        { status: 400 }
      );
    }

    const result = createTransfer({
      fromAccountId: Number(body.fromAccountId),
      toAccountId: Number(body.toAccountId),
      amount: Number(body.amount),
      description: body.description,
      date: body.date,
      categoryId: body.categoryId ? Number(body.categoryId) : undefined,
      notes: body.notes,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create transfer" },
      { status: 500 }
    );
  }
}
