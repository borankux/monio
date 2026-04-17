import { NextResponse } from "next/server";
import { importCsv } from "@/lib/import-csv";
import type { FieldMapping } from "@/lib/import-csv";

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") ?? "";

    let csvText: string;
    let accountId: number;
    let fieldMapping: FieldMapping | undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");

      if (!file || !(file instanceof File)) {
        return NextResponse.json(
          { error: "No file provided" },
          { status: 400 }
        );
      }

      csvText = await file.text();
      const accountIdStr = formData.get("accountId") as string | null;
      if (!accountIdStr) {
        return NextResponse.json(
          { error: "accountId is required" },
          { status: 400 }
        );
      }
      accountId = Number(accountIdStr);

      const mappingStr = formData.get("fieldMapping") as string | null;
      if (mappingStr) {
        try {
          fieldMapping = JSON.parse(mappingStr);
        } catch {
          return NextResponse.json(
            { error: "Invalid fieldMapping JSON" },
            { status: 400 }
          );
        }
      }
    } else {
      const body = await request.json();
      if (!body.csvText || !body.accountId) {
        return NextResponse.json(
          { error: "csvText and accountId are required" },
          { status: 400 }
        );
      }
      csvText = body.csvText;
      accountId = Number(body.accountId);
      fieldMapping = body.fieldMapping;
    }

    if (isNaN(accountId)) {
      return NextResponse.json(
        { error: "accountId must be a number" },
        { status: 400 }
      );
    }

    const result = importCsv(csvText, accountId, fieldMapping);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to import CSV" },
      { status: 500 }
    );
  }
}
