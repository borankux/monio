import { eq, and, sql } from "drizzle-orm";
import { db as defaultDb } from "@/db";
import { transactions } from "@/db/schema";
import type { SQLiteInsertValue } from "drizzle-orm/sqlite-core";

type Db = typeof defaultDb;

export interface FieldMapping {
  date?: string;
  amount?: string;
  description?: string;
  payee?: string;
  category?: string;
}

const DEFAULT_MAPPING: FieldMapping = {
  date: "date",
  amount: "amount",
  description: "description",
  payee: "payee",
  category: "category",
};

export interface ImportResult {
  imported: number;
  skipped: number;
  errors: string[];
}

/**
 * Parse CSV text into an array of objects.
 * Handles quoted fields (with embedded commas) and both \r\n and \n line endings.
 */
export function parseCsv(csvText: string): Record<string, string>[] {
  const lines = splitCsvLines(csvText);
  if (lines.length === 0) return [];

  const headers = parseCsvLine(lines[0]);
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line === "") continue;

    const values = parseCsvLine(line);
    const row: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) {
      row[headers[j]] = values[j] ?? "";
    }
    rows.push(row);
  }

  return rows;
}

/**
 * Split CSV text into lines, normalizing \r\n to \n first.
 */
function splitCsvLines(text: string): string[] {
  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  return normalized.split("\n");
}

/**
 * Parse a single CSV line into an array of field values.
 * Handles quoted fields that may contain commas.
 */
function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (inQuotes) {
      if (char === '"') {
        // Check for escaped quote ""
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++; // skip next quote
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        fields.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
  }

  // Push the last field
  fields.push(current.trim());

  return fields;
}

/**
 * Import CSV transactions with deduplication.
 *
 * For each row:
 *   1. Apply field mapping (CSV column name -> our field name)
 *   2. Check for duplicates (same accountId + date + amount + payee)
 *   3. If duplicate -> skip
 *   4. If new -> create transaction
 */
export function importCsv(
  csvText: string,
  accountId: number,
  fieldMapping?: FieldMapping,
  db?: Db
): ImportResult {
  const database = db ?? defaultDb;
  const mapping = { ...DEFAULT_MAPPING, ...fieldMapping };
  const result: ImportResult = { imported: 0, skipped: 0, errors: [] };

  const rows = parseCsv(csvText);

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 2; // 1-indexed, plus 1 for header row

    try {
      // Apply field mapping
      const dateValue = mapping.date ? row[mapping.date] : undefined;
      const amountValue = mapping.amount ? row[mapping.amount] : undefined;
      const description = mapping.description ? row[mapping.description] : undefined;
      const payee = mapping.payee ? row[mapping.payee] : undefined;
      const categoryValue = mapping.category ? row[mapping.category] : undefined;

      if (!dateValue) {
        result.errors.push(`Row ${rowNum}: missing date`);
        continue;
      }

      if (!amountValue || isNaN(Number(amountValue))) {
        result.errors.push(`Row ${rowNum}: missing or invalid amount`);
        continue;
      }

      const amount = Number(amountValue);
      const type = amount >= 0 ? ("income" as const) : ("expense" as const);
      const trimmedPayee = (payee ?? "").trim();

      // Dedup: check if transaction with same accountId + date + amount + payee exists
      // Case-insensitive payee match: compare lowercased values via SQL LOWER()
      const payeeCondition = trimmedPayee
        ? sql`LOWER(${transactions.payee}) = LOWER(${trimmedPayee})`
        : sql`(${transactions.payee} IS NULL OR ${transactions.payee} = '')`;

      const existing = database
        .select()
        .from(transactions)
        .where(
          and(
            eq(transactions.accountId, accountId),
            eq(transactions.date, dateValue.trim()),
            eq(transactions.amount, amount),
            payeeCondition
          )
        )
        .get();

      if (existing) {
        result.skipped++;
        continue;
      }

      // Create the transaction
      const newTx: SQLiteInsertValue<typeof transactions> = {
        accountId,
        amount,
        type,
        date: dateValue.trim(),
        description: description?.trim() || null,
        payee: payee?.trim() || null,
        categoryId: categoryValue ? Number(categoryValue) || null : null,
        source: "import",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      database.insert(transactions).values(newTx).run();
      result.imported++;
    } catch (err) {
      result.errors.push(
        `Row ${rowNum}: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  return result;
}
