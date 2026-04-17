import { NextResponse } from "next/server";
import { createRawLog, listRawLogs } from "@/lib/raw-logs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const processedParam = searchParams.get("processed");
    const filters: { processed?: boolean } = {};
    if (processedParam !== null) {
      filters.processed = processedParam === "true";
    }
    const items = listRawLogs(filters);
    return NextResponse.json(items);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to list raw logs" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.rawText || !body.timestamp) {
      return NextResponse.json(
        { error: "rawText and timestamp are required" },
        { status: 400 }
      );
    }
    const item = createRawLog(body);
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create raw log" },
      { status: 500 }
    );
  }
}
