import { describe, it, expect } from "vitest";
import { createTestDb } from "./setup";
import {
  createTransaction,
  listTransactions,
  getTransaction,
  updateTransaction,
  deleteTransaction,
  createTransfer,
} from "@/lib/transactions";
import { createAccount } from "@/lib/accounts";
import { createCategory } from "@/lib/categories";

describe("transactions lib", () => {
  function setup() {
    const { db } = createTestDb();
    const now = new Date().toISOString();

    const checking = createAccount(
      { name: "Checking", type: "checking", balance: 1000, isActive: true, createdAt: now },
      db
    );
    const savings = createAccount(
      { name: "Savings", type: "savings", balance: 5000, isActive: true, createdAt: now },
      db
    );
    const salaryCat = createCategory(
      { name: "Salary", type: "income", sortOrder: 0, isActive: true },
      db
    );
    const foodCat = createCategory(
      { name: "Food", type: "expense", sortOrder: 0, isActive: true },
      db
    );

    return { db, checking, savings, salaryCat, foodCat, now };
  }

  // ── createTransaction ─────────────────────────────────────────────

  it("createTransaction inserts an income transaction", () => {
    const { db, checking, salaryCat, now } = setup();

    const tx = createTransaction(
      {
        accountId: checking.id,
        categoryId: salaryCat.id,
        amount: 5000,
        type: "income",
        description: "Monthly salary",
        payee: "Employer",
        date: "2026-04-01",
        source: "manual",
        createdAt: now,
        updatedAt: now,
      },
      db
    );

    expect(tx.id).toBeDefined();
    expect(tx.accountId).toBe(checking.id);
    expect(tx.amount).toBe(5000);
    expect(tx.type).toBe("income");
    expect(tx.description).toBe("Monthly salary");
    expect(tx.payee).toBe("Employer");
    expect(tx.date).toBe("2026-04-01");
  });

  it("createTransaction inserts an expense transaction (negative amount)", () => {
    const { db, checking, foodCat, now } = setup();

    const tx = createTransaction(
      {
        accountId: checking.id,
        categoryId: foodCat.id,
        amount: -42.5,
        type: "expense",
        description: "Lunch",
        payee: "Restaurant",
        date: "2026-04-02",
        source: "manual",
        createdAt: now,
        updatedAt: now,
      },
      db
    );

    expect(tx.amount).toBe(-42.5);
    expect(tx.type).toBe("expense");
    expect(tx.categoryId).toBe(foodCat.id);
  });

  // ── listTransactions ──────────────────────────────────────────────

  it("listTransactions returns all transactions when no filters", () => {
    const { db, checking, foodCat, now } = setup();

    createTransaction(
      { accountId: checking.id, categoryId: foodCat.id, amount: -10, type: "expense", date: "2026-04-01", source: "manual", createdAt: now, updatedAt: now },
      db
    );
    createTransaction(
      { accountId: checking.id, categoryId: null, amount: 100, type: "income", date: "2026-04-02", source: "manual", createdAt: now, updatedAt: now },
      db
    );

    const all = listTransactions({}, db);
    expect(all).toHaveLength(2);
  });

  it("listTransactions filters by accountId", () => {
    const { db, checking, savings, foodCat, now } = setup();

    createTransaction(
      { accountId: checking.id, categoryId: foodCat.id, amount: -10, type: "expense", date: "2026-04-01", source: "manual", createdAt: now, updatedAt: now },
      db
    );
    createTransaction(
      { accountId: savings.id, categoryId: null, amount: 100, type: "income", date: "2026-04-02", source: "manual", createdAt: now, updatedAt: now },
      db
    );

    const result = listTransactions({ accountId: checking.id }, db);
    expect(result).toHaveLength(1);
    expect(result[0].accountId).toBe(checking.id);
  });

  it("listTransactions filters by type", () => {
    const { db, checking, foodCat, now } = setup();

    createTransaction(
      { accountId: checking.id, categoryId: foodCat.id, amount: -10, type: "expense", date: "2026-04-01", source: "manual", createdAt: now, updatedAt: now },
      db
    );
    createTransaction(
      { accountId: checking.id, categoryId: null, amount: 100, type: "income", date: "2026-04-02", source: "manual", createdAt: now, updatedAt: now },
      db
    );

    const expenses = listTransactions({ type: "expense" }, db);
    expect(expenses).toHaveLength(1);
    expect(expenses[0].type).toBe("expense");
  });

  it("listTransactions filters by categoryId", () => {
    const { db, checking, foodCat, salaryCat, now } = setup();

    createTransaction(
      { accountId: checking.id, categoryId: foodCat.id, amount: -10, type: "expense", date: "2026-04-01", source: "manual", createdAt: now, updatedAt: now },
      db
    );
    createTransaction(
      { accountId: checking.id, categoryId: salaryCat.id, amount: 5000, type: "income", date: "2026-04-02", source: "manual", createdAt: now, updatedAt: now },
      db
    );

    const result = listTransactions({ categoryId: foodCat.id }, db);
    expect(result).toHaveLength(1);
    expect(result[0].categoryId).toBe(foodCat.id);
  });

  it("listTransactions filters by date range", () => {
    const { db, checking, foodCat, now } = setup();

    createTransaction(
      { accountId: checking.id, categoryId: foodCat.id, amount: -10, type: "expense", date: "2026-04-01", source: "manual", createdAt: now, updatedAt: now },
      db
    );
    createTransaction(
      { accountId: checking.id, categoryId: foodCat.id, amount: -20, type: "expense", date: "2026-04-15", source: "manual", createdAt: now, updatedAt: now },
      db
    );
    createTransaction(
      { accountId: checking.id, categoryId: foodCat.id, amount: -30, type: "expense", date: "2026-04-30", source: "manual", createdAt: now, updatedAt: now },
      db
    );

    const mid = listTransactions({ dateFrom: "2026-04-10", dateTo: "2026-04-20" }, db);
    expect(mid).toHaveLength(1);
    expect(mid[0].date).toBe("2026-04-15");
    expect(mid[0].amount).toBe(-20);
  });

  it("listTransactions filters by dateFrom only", () => {
    const { db, checking, foodCat, now } = setup();

    createTransaction(
      { accountId: checking.id, categoryId: foodCat.id, amount: -10, type: "expense", date: "2026-04-01", source: "manual", createdAt: now, updatedAt: now },
      db
    );
    createTransaction(
      { accountId: checking.id, categoryId: foodCat.id, amount: -20, type: "expense", date: "2026-04-15", source: "manual", createdAt: now, updatedAt: now },
      db
    );

    const result = listTransactions({ dateFrom: "2026-04-10" }, db);
    expect(result).toHaveLength(1);
    expect(result[0].date).toBe("2026-04-15");
  });

  it("listTransactions combines multiple filters", () => {
    const { db, checking, savings, foodCat, now } = setup();

    createTransaction(
      { accountId: checking.id, categoryId: foodCat.id, amount: -10, type: "expense", date: "2026-04-01", source: "manual", createdAt: now, updatedAt: now },
      db
    );
    createTransaction(
      { accountId: checking.id, categoryId: foodCat.id, amount: -20, type: "expense", date: "2026-04-15", source: "manual", createdAt: now, updatedAt: now },
      db
    );
    createTransaction(
      { accountId: savings.id, categoryId: foodCat.id, amount: -30, type: "expense", date: "2026-04-15", source: "manual", createdAt: now, updatedAt: now },
      db
    );

    const result = listTransactions({ accountId: checking.id, dateFrom: "2026-04-10" }, db);
    expect(result).toHaveLength(1);
    expect(result[0].accountId).toBe(checking.id);
    expect(result[0].date).toBe("2026-04-15");
  });

  // ── getTransaction ────────────────────────────────────────────────

  it("getTransaction returns a transaction by id", () => {
    const { db, checking, salaryCat, now } = setup();

    const created = createTransaction(
      { accountId: checking.id, categoryId: salaryCat.id, amount: 100, type: "income", date: "2026-04-01", source: "manual", createdAt: now, updatedAt: now },
      db
    );

    const found = getTransaction(created.id, db);
    expect(found).toBeDefined();
    expect(found!.id).toBe(created.id);
    expect(found!.amount).toBe(100);
  });

  it("getTransaction returns undefined for non-existent id", () => {
    const { db } = setup();
    const found = getTransaction(999, db);
    expect(found).toBeUndefined();
  });

  // ── updateTransaction ─────────────────────────────────────────────

  it("updateTransaction updates specified fields", () => {
    const { db, checking, foodCat, salaryCat, now } = setup();

    const created = createTransaction(
      { accountId: checking.id, categoryId: foodCat.id, amount: -10, type: "expense", description: "Lunch", date: "2026-04-01", source: "manual", createdAt: now, updatedAt: now },
      db
    );

    const updated = updateTransaction(created.id, {
      amount: -15,
      description: "Lunch + coffee",
      categoryId: salaryCat.id,
    }, db);

    expect(updated.amount).toBe(-15);
    expect(updated.description).toBe("Lunch + coffee");
    expect(updated.categoryId).toBe(salaryCat.id);
    expect(updated.type).toBe("expense"); // unchanged
  });

  it("updateTransaction refreshes updatedAt timestamp", () => {
    const { db, checking, foodCat, now } = setup();

    const created = createTransaction(
      { accountId: checking.id, categoryId: foodCat.id, amount: -10, type: "expense", date: "2026-04-01", source: "manual", createdAt: now, updatedAt: "2026-01-01T00:00:00.000Z" },
      db
    );

    const updated = updateTransaction(created.id, { amount: -20 }, db);
    // updatedAt should be refreshed to a recent timestamp (not the original)
    expect(updated.updatedAt).not.toBe("2026-01-01T00:00:00.000Z");
    expect(new Date(updated.updatedAt).getTime()).toBeGreaterThan(0);
  });

  // ── deleteTransaction ─────────────────────────────────────────────

  it("deleteTransaction removes the transaction", () => {
    const { db, checking, foodCat, now } = setup();

    const created = createTransaction(
      { accountId: checking.id, categoryId: foodCat.id, amount: -10, type: "expense", date: "2026-04-01", source: "manual", createdAt: now, updatedAt: now },
      db
    );

    const deleted = deleteTransaction(created.id, db);
    expect(deleted).toBeDefined();
    expect(deleted!.id).toBe(created.id);

    const found = getTransaction(created.id, db);
    expect(found).toBeUndefined();
  });

  // ── createTransfer ────────────────────────────────────────────────

  it("createTransfer creates two linked transaction rows", () => {
    const { db, checking, savings, now } = setup();

    const result = createTransfer(
      {
        fromAccountId: checking.id,
        toAccountId: savings.id,
        amount: 500,
        description: "Move to savings",
        date: "2026-04-10",
      },
      db
    );

    // From transaction: negative amount from checking
    expect(result.from.accountId).toBe(checking.id);
    expect(result.from.amount).toBe(-500);
    expect(result.from.type).toBe("transfer");
    expect(result.from.description).toBe("Move to savings");
    expect(result.from.transferPairId).toBe(result.to.id);

    // To transaction: positive amount to savings
    expect(result.to.accountId).toBe(savings.id);
    expect(result.to.amount).toBe(500);
    expect(result.to.type).toBe("transfer");
    expect(result.to.description).toBe("Move to savings");
    expect(result.to.transferPairId).toBe(result.from.id);

    // Cross-linked pair IDs
    expect(result.from.transferPairId).toBe(result.to.id);
    expect(result.to.transferPairId).toBe(result.from.id);
  });

  it("createTransfer rows appear in listTransactions with type filter", () => {
    const { db, checking, savings } = setup();

    createTransfer(
      {
        fromAccountId: checking.id,
        toAccountId: savings.id,
        amount: 200,
        date: "2026-04-05",
      },
      db
    );

    const transfers = listTransactions({ type: "transfer" }, db);
    expect(transfers).toHaveLength(2);
    expect(transfers.every((t) => t.type === "transfer")).toBe(true);
  });

  it("createTransfer with notes and categoryId", () => {
    const { db, checking, savings, foodCat } = setup();

    const result = createTransfer(
      {
        fromAccountId: checking.id,
        toAccountId: savings.id,
        amount: 100,
        date: "2026-04-05",
        categoryId: foodCat.id,
        notes: "Monthly transfer",
      },
      db
    );

    expect(result.from.categoryId).toBe(foodCat.id);
    expect(result.from.notes).toBe("Monthly transfer");
    expect(result.to.categoryId).toBe(foodCat.id);
    expect(result.to.notes).toBe("Monthly transfer");
  });
});
