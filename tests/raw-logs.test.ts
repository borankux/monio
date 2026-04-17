import { describe, it, expect } from "vitest";
import { createTestDb } from "./setup";
import { createAccount } from "@/lib/accounts";
import { createTransaction } from "@/lib/transactions";
import {
  createRawLog,
  listRawLogs,
  getRawLog,
  updateRawLog,
  deleteRawLog,
} from "@/lib/raw-logs";

describe("raw-logs lib", () => {
  function getLibs() {
    const { db } = createTestDb();
    const now = new Date().toISOString();

    // Seed an account and a transaction for FK references
    const account = createAccount(
      { name: "Checking", type: "checking", balance: 1000, isActive: true, createdAt: now },
      db
    );
    const transaction = createTransaction(
      {
        accountId: account.id,
        amount: -5.5,
        type: "expense",
        date: "2026-04-18",
        source: "manual",
        createdAt: now,
        updatedAt: now,
      },
      db
    );

    return {
      db,
      now,
      account,
      transaction,
      create: (d: Parameters<typeof createRawLog>[0]) => createRawLog(d, db),
      list: (filters?: Parameters<typeof listRawLogs>[0]) => listRawLogs(filters ?? {}, db),
      get: (id: number) => getRawLog(id, db),
      update: (id: number, d: Parameters<typeof updateRawLog>[1]) => updateRawLog(id, d, db),
      del: (id: number) => deleteRawLog(id, db),
    };
  }

  it("createRawLog inserts a new log entry", () => {
    const { create, now } = getLibs();

    const log = create({
      rawText: "Starbucks $5.50 coffee",
      timestamp: "2026-04-18T09:30:00Z",
      processed: false,
      transactionId: null,
      createdAt: now,
    });

    expect(log.id).toBe(1);
    expect(log.rawText).toBe("Starbucks $5.50 coffee");
    expect(log.timestamp).toBe("2026-04-18T09:30:00Z");
    expect(log.processed).toBe(false);
    expect(log.transactionId).toBeNull();
  });

  it("createRawLog sets defaults correctly", () => {
    const { create, now } = getLibs();

    const log = create({
      rawText: "Uber ride $12",
      timestamp: "2026-04-18T10:00:00Z",
      createdAt: now,
    });

    expect(log.processed).toBe(false);
    expect(log.transactionId).toBeNull();
  });

  it("listRawLogs returns all logs without filter", () => {
    const { create, list, now } = getLibs();

    create({ rawText: "Log 1", timestamp: "2026-04-18T08:00:00Z", processed: false, createdAt: now });
    create({ rawText: "Log 2", timestamp: "2026-04-18T09:00:00Z", processed: true, createdAt: now });

    const result = list();
    expect(result).toHaveLength(2);
  });

  it("listRawLogs filters by processed=false", () => {
    const { create, list, now } = getLibs();

    create({ rawText: "Unprocessed", timestamp: "2026-04-18T08:00:00Z", processed: false, createdAt: now });
    create({ rawText: "Processed", timestamp: "2026-04-18T09:00:00Z", processed: true, createdAt: now });

    const result = list({ processed: false });
    expect(result).toHaveLength(1);
    expect(result[0].rawText).toBe("Unprocessed");
  });

  it("listRawLogs filters by processed=true", () => {
    const { create, list, now } = getLibs();

    create({ rawText: "Unprocessed", timestamp: "2026-04-18T08:00:00Z", processed: false, createdAt: now });
    create({ rawText: "Processed", timestamp: "2026-04-18T09:00:00Z", processed: true, createdAt: now });

    const result = list({ processed: true });
    expect(result).toHaveLength(1);
    expect(result[0].rawText).toBe("Processed");
  });

  it("getRawLog returns log by id", () => {
    const { create, get, now } = getLibs();

    const created = create({
      rawText: "Amazon $29.99",
      timestamp: "2026-04-18T12:00:00Z",
      processed: false,
      createdAt: now,
    });

    const found = get(created.id);
    expect(found).toBeDefined();
    expect(found!.rawText).toBe("Amazon $29.99");
  });

  it("getRawLog returns undefined for non-existent id", () => {
    const { get } = getLibs();
    expect(get(999)).toBeUndefined();
  });

  it("updateRawLog updates specified fields", () => {
    const { create, update, transaction, now } = getLibs();

    const created = create({
      rawText: "Pending log",
      timestamp: "2026-04-18T14:00:00Z",
      processed: false,
      createdAt: now,
    });

    const updated = update(created.id, {
      processed: true,
      transactionId: transaction.id,
    });

    expect(updated.processed).toBe(true);
    expect(updated.transactionId).toBe(transaction.id);
    expect(updated.rawText).toBe("Pending log");
  });

  it("deleteRawLog hard-deletes the log", () => {
    const { create, del, get, list, now } = getLibs();

    const created = create({
      rawText: "To delete",
      timestamp: "2026-04-18T15:00:00Z",
      createdAt: now,
    });

    const deleted = del(created.id);
    expect(deleted.id).toBe(created.id);

    expect(list()).toHaveLength(0);
    expect(get(created.id)).toBeUndefined();
  });

  it("listRawLogs returns empty array when no logs", () => {
    const { list } = getLibs();
    expect(list()).toEqual([]);
  });
});
