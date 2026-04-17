import { NextResponse } from "next/server";
import { getRawLog, updateRawLog, deleteRawLog } from "@/lib/raw-logs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const item = getRawLog(Number(id));
    if (!item) {
      return NextResponse.json(
        { error: "Raw log not found" },
        { status: 404 }
      );
    }
    return NextResponse.json(item);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to get raw log" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const item = updateRawLog(Number(id), body);
    if (!item) {
      return NextResponse.json(
        { error: "Raw log not found" },
        { status: 404 }
      );
    }
    return NextResponse.json(item);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to update raw log" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const item = deleteRawLog(Number(id));
    if (!item) {
      return NextResponse.json(
        { error: "Raw log not found" },
        { status: 404 }
      );
    }
    return NextResponse.json(item);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to delete raw log" },
      { status: 500 }
    );
  }
}
