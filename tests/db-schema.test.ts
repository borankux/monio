import { describe, it, expect } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb } from "./setup";
import { accounts, categories, transactions, recurring, debts, goals, rawLogs } from "@/db/schema";

describe("database schema", () => {
  it("inserts and queries an account", () => {
    const { db } = createTestDb();

    const inserted = db.insert(accounts).values({
      name: "Chase Checking",
      type: "checking",
      balance: 1000.50,
      isActive: true,
      createdAt: new Date().toISOString(),
    }).returning().get();

    expect(inserted.id).toBe(1);
    expect(inserted.name).toBe("Chase Checking");
    expect(inserted.type).toBe("checking");
    expect(inserted.balance).toBe(1000.50);
    expect(inserted.isActive).toBe(true);

    const result = db.select().from(accounts).where(eq(accounts.id, inserted.id)).get();
    expect(result).toBeDefined();
    expect(result!.name).toBe("Chase Checking");
  });

  it("inserts a category with self-referencing parent", () => {
    const { db } = createTestDb();

    const parent = db.insert(categories).values({
      name: "Food",
      type: "expense",
      sortOrder: 0,
      isActive: true,
    }).returning().get();

    const child = db.insert(categories).values({
      name: "Restaurants",
      type: "expense",
      parentId: parent.id,
      sortOrder: 1,
      isActive: true,
    }).returning().get();

    expect(child.parentId).toBe(parent.id);
  });

  it("inserts a transaction linked to account and category", () => {
    const { db } = createTestDb();

    const account = db.insert(accounts).values({
      name: "Wallet",
      type: "cash",
      balance: 500,
      isActive: true,
      createdAt: new Date().toISOString(),
    }).returning().get();

    const category = db.insert(categories).values({
      name: "Salary",
      type: "income",
      sortOrder: 0,
      isActive: true,
    }).returning().get();

    const tx = db.insert(transactions).values({
      accountId: account.id,
      categoryId: category.id,
      amount: 3000,
      type: "income",
      description: "Monthly salary",
      date: "2026-04-01",
      source: "manual",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }).returning().get();

    expect(tx.accountId).toBe(account.id);
    expect(tx.categoryId).toBe(category.id);
    expect(tx.amount).toBe(3000);
    expect(tx.type).toBe("income");
  });

  it("inserts a recurring entry", () => {
    const { db } = createTestDb();

    const account = db.insert(accounts).values({
      name: "Checking",
      type: "checking",
      balance: 0,
      isActive: true,
      createdAt: new Date().toISOString(),
    }).returning().get();

    const rec = db.insert(recurring).values({
      description: "Netflix",
      amount: 15.99,
      accountId: account.id,
      frequency: "monthly",
      nextDate: "2026-05-01",
      type: "subscription",
      isActive: true,
      createdAt: new Date().toISOString(),
    }).returning().get();

    expect(rec.description).toBe("Netflix");
    expect(rec.frequency).toBe("monthly");
    expect(rec.type).toBe("subscription");
  });

  it("inserts a debt", () => {
    const { db } = createTestDb();

    const account = db.insert(accounts).values({
      name: "Credit Card",
      type: "credit_card",
      balance: 0,
      isActive: true,
      createdAt: new Date().toISOString(),
    }).returning().get();

    const debt = db.insert(debts).values({
      name: "Student Loan",
      type: "loan",
      totalAmount: 50000,
      remaining: 35000,
      interestRate: 4.5,
      monthlyPayment: 500,
      startDate: "2020-01-01",
      accountId: account.id,
      isActive: true,
    }).returning().get();

    expect(debt.name).toBe("Student Loan");
    expect(debt.remaining).toBe(35000);
    expect(debt.interestRate).toBe(4.5);
  });

  it("inserts a goal", () => {
    const { db } = createTestDb();

    const goal = db.insert(goals).values({
      name: "Emergency Fund",
      targetAmount: 10000,
      savedAmount: 3000,
      targetDate: "2026-12-31",
      priority: "high",
      status: "saving",
      createdAt: new Date().toISOString(),
    }).returning().get();

    expect(goal.name).toBe("Emergency Fund");
    expect(goal.priority).toBe("high");
    expect(goal.status).toBe("saving");
  });

  it("inserts a raw log", () => {
    const { db } = createTestDb();

    const log = db.insert(rawLogs).values({
      rawText: "Spent $12.50 at Starbucks",
      timestamp: new Date().toISOString(),
      processed: false,
      createdAt: new Date().toISOString(),
    }).returning().get();

    expect(log.rawText).toBe("Spent $12.50 at Starbucks");
    expect(log.processed).toBe(false);
  });
});
