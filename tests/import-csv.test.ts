import { describe, it, expect } from "vitest";
import { createTestDb } from "./setup";
import { parseCsv, importCsv } from "@/lib/import-csv";
import { createAccount } from "@/lib/accounts";

describe("parseCsv", () => {
  it("parses simple CSV", () => {
    const csv = `date,amount,description,payee
2026-04-01,-50.00,Groceries,Supermarket
2026-04-02,5000.00,Salary,Employer`;

    const rows = parseCsv(csv);

    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({
      date: "2026-04-01",
      amount: "-50.00",
      description: "Groceries",
      payee: "Supermarket",
    });
    expect(rows[1]).toEqual({
      date: "2026-04-02",
      amount: "5000.00",
      description: "Salary",
      payee: "Employer",
    });
  });

  it("handles quoted fields with commas inside", () => {
    const csv = `date,amount,description,payee
2026-04-01,-50.00,"Groceries, organic","Whole Foods Market"`;

    const rows = parseCsv(csv);

    expect(rows).toHaveLength(1);
    expect(rows[0].description).toBe("Groceries, organic");
    expect(rows[0].payee).toBe("Whole Foods Market");
  });

  it("handles \\r\\n line endings", () => {
    const csv = "date,amount\r\n2026-04-01,-50\r\n2026-04-02,100\r\n";

    const rows = parseCsv(csv);

    expect(rows).toHaveLength(2);
    expect(rows[0].date).toBe("2026-04-01");
    expect(rows[1].date).toBe("2026-04-02");
  });

  it("skips empty lines", () => {
    const csv = `date,amount

2026-04-01,-50

`;

    const rows = parseCsv(csv);

    expect(rows).toHaveLength(1);
    expect(rows[0].date).toBe("2026-04-01");
  });

  it("handles escaped quotes inside quoted fields", () => {
    const csv = `date,amount,description
2026-04-01,-50,"He said ""hello"""`;

    const rows = parseCsv(csv);

    expect(rows).toHaveLength(1);
    expect(rows[0].description).toBe('He said "hello"');
  });

  it("returns empty array for empty input", () => {
    expect(parseCsv("")).toEqual([]);
  });
});

describe("importCsv", () => {
  function setup() {
    const { db } = createTestDb();
    const now = new Date().toISOString();

    const checking = createAccount(
      { name: "Checking", type: "checking", balance: 1000, isActive: true, createdAt: now },
      db
    );

    return { db, checking, now };
  }

  it("imports new transactions", () => {
    const { db, checking } = setup();
    const csv = `date,amount,description,payee
2026-04-01,-50.00,Groceries,Supermarket
2026-04-02,5000.00,Salary,Employer`;

    const result = importCsv(csv, checking.id, undefined, db);

    expect(result.imported).toBe(2);
    expect(result.skipped).toBe(0);
    expect(result.errors).toHaveLength(0);
  });

  it("skips duplicates (same date + amount + payee)", () => {
    const { db, checking } = setup();

    // First import
    const csv1 = `date,amount,description,payee
2026-04-01,-50.00,Groceries,Supermarket`;
    const result1 = importCsv(csv1, checking.id, undefined, db);
    expect(result1.imported).toBe(1);

    // Second import with same data
    const csv2 = `date,amount,description,payee
2026-04-01,-50.00,Groceries,Supermarket`;
    const result2 = importCsv(csv2, checking.id, undefined, db);
    expect(result2.imported).toBe(0);
    expect(result2.skipped).toBe(1);
  });

  it("imports different transactions on same date if amount or payee differs", () => {
    const { db, checking } = setup();

    const csv = `date,amount,description,payee
2026-04-01,-50.00,Groceries,Supermarket
2026-04-01,-30.00,Coffee,Cafe
2026-04-01,-50.00,Lunch,Restaurant`;

    const result = importCsv(csv, checking.id, undefined, db);

    expect(result.imported).toBe(3);
    expect(result.skipped).toBe(0);
  });

  it("handles custom field mapping", () => {
    const { db, checking } = setup();

    // Bank-style CSV with different column names
    const csv = `Trans Date,Value,Memo,Name
2026-04-01,-50.00,Groceries,Supermarket
2026-04-02,5000.00,Salary,Employer`;

    const mapping = {
      date: "Trans Date",
      amount: "Value",
      description: "Memo",
      payee: "Name",
    };

    const result = importCsv(csv, checking.id, mapping, db);

    expect(result.imported).toBe(2);
    expect(result.errors).toHaveLength(0);
  });

  it("auto-detects type based on amount sign", async () => {
    const { db, checking } = setup();

    const csv = `date,amount,description,payee
2026-04-01,-50.00,Groceries,Supermarket
2026-04-02,5000.00,Salary,Employer`;

    importCsv(csv, checking.id, undefined, db);

    // Verify via listing transactions
    const { listTransactions } = await import("@/lib/transactions");
    const all = listTransactions({}, db);
    expect(all).toHaveLength(2);

    const expense = all.find((t) => t.amount < 0);
    const income = all.find((t) => t.amount > 0);
    expect(expense?.type).toBe("expense");
    expect(income?.type).toBe("income");
  });

  it("sets source to 'import'", async () => {
    const { db, checking } = setup();

    const csv = `date,amount,description,payee
2026-04-01,-50.00,Groceries,Supermarket`;

    importCsv(csv, checking.id, undefined, db);

    const { listTransactions } = await import("@/lib/transactions");
    const all = listTransactions({}, db);
    expect(all[0].source).toBe("import");
  });

  it("reports errors for rows with missing date", () => {
    const { db, checking } = setup();

    const csv = `date,amount,description,payee
,-50.00,Groceries,Supermarket`;

    const result = importCsv(csv, checking.id, undefined, db);

    expect(result.imported).toBe(0);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain("missing date");
  });

  it("reports errors for rows with invalid amount", () => {
    const { db, checking } = setup();

    const csv = `date,amount,description,payee
2026-04-01,abc,Groceries,Supermarket`;

    const result = importCsv(csv, checking.id, undefined, db);

    expect(result.imported).toBe(0);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain("invalid amount");
  });

  it("handles mixed valid and invalid rows", () => {
    const { db, checking } = setup();

    const csv = `date,amount,description,payee
2026-04-01,-50.00,Groceries,Supermarket
2026-04-02,abc,Invalid,Test
2026-04-03,100.00,Valid,Test`;

    const result = importCsv(csv, checking.id, undefined, db);

    expect(result.imported).toBe(2);
    expect(result.errors).toHaveLength(1);
    expect(result.skipped).toBe(0);
  });
});
