import { NextResponse } from "next/server";
import { createTransaction, listTransactions } from "@/lib/transactions";
import type { TransactionFilters } from "@/lib/transactions";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const filters: TransactionFilters = {};
    if (searchParams.has("accountId")) {
      filters.accountId = Number(searchParams.get("accountId"));
    }
    if (searchParams.has("categoryId")) {
      filters.categoryId = Number(searchParams.get("categoryId"));
    }
    if (searchParams.has("type")) {
      filters.type = searchParams.get("type") as TransactionFilters["type"];
    }
    if (searchParams.has("dateFrom")) {
      filters.dateFrom = searchParams.get("dateFrom")!;
    }
    if (searchParams.has("dateTo")) {
      filters.dateTo = searchParams.get("dateTo")!;
    }
    if (searchParams.has("search")) {
      filters.search = searchParams.get("search")!;
    }

    const result = listTransactions(filters);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to list transactions" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.accountId || !body.type || !body.date || body.amount === undefined) {
      return NextResponse.json(
        { error: "accountId, type, date, and amount are required" },
        { status: 400 }
      );
    }
    const tx = createTransaction(body);
    return NextResponse.json(tx, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create transaction" },
      { status: 500 }
    );
  }
}
