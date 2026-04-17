import { NextResponse } from "next/server";
import { getRecurring, updateRecurring, deleteRecurring } from "@/lib/recurring";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const item = getRecurring(Number(id));
    if (!item) {
      return NextResponse.json(
        { error: "Recurring item not found" },
        { status: 404 }
      );
    }
    return NextResponse.json(item);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to get recurring item" },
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
    const item = updateRecurring(Number(id), body);
    if (!item) {
      return NextResponse.json(
        { error: "Recurring item not found" },
        { status: 404 }
      );
    }
    return NextResponse.json(item);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to update recurring item" },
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
    const item = deleteRecurring(Number(id));
    if (!item) {
      return NextResponse.json(
        { error: "Recurring item not found" },
        { status: 404 }
      );
    }
    return NextResponse.json(item);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to delete recurring item" },
      { status: 500 }
    );
  }
}
