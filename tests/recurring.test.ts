import { describe, it, expect } from "vitest";
import { createTestDb } from "./setup";
import { createAccount } from "@/lib/accounts";
import {
  createRecurring,
  listRecurring,
  getRecurring,
  updateRecurring,
  deleteRecurring,
} from "@/lib/recurring";

describe("recurring lib", () => {
  function getLibs() {
    const { db } = createTestDb();
    const now = new Date().toISOString();

    // Seed a required account
    const account = createAccount(
      { name: "Checking", type: "checking", balance: 1000, isActive: true, createdAt: now },
      db
    );

    return {
      db,
      account,
      now,
      create: (d: Parameters<typeof createRecurring>[0]) => createRecurring(d, db),
      list: () => listRecurring(db),
      get: (id: number) => getRecurring(id, db),
      update: (id: number, d: Parameters<typeof updateRecurring>[1]) => updateRecurring(id, d, db),
      del: (id: number) => deleteRecurring(id, db),
    };
  }

  it("createRecurring inserts a new recurring item", () => {
    const { create, account, now } = getLibs();

    const item = create({
      description: "Monthly Salary",
      amount: 5000,
      accountId: account.id,
      frequency: "monthly",
      nextDate: "2026-05-01",
      type: "salary",
      isActive: true,
      createdAt: now,
    });

    expect(item.id).toBe(1);
    expect(item.description).toBe("Monthly Salary");
    expect(item.amount).toBe(5000);
    expect(item.frequency).toBe("monthly");
    expect(item.type).toBe("salary");
    expect(item.isActive).toBe(true);
  });

  it("createRecurring with all optional fields", () => {
    const { create, account, now } = getLibs();

    const item = create({
      description: "Netflix",
      amount: -15.99,
      accountId: account.id,
      categoryId: null,
      frequency: "monthly",
      nextDate: "2026-05-15",
      monthlyDueDay: 15,
      type: "subscription",
      isActive: true,
      createdAt: now,
    });

    expect(item.monthlyDueDay).toBe(15);
    expect(item.categoryId).toBeNull();
  });

  it("listRecurring returns only active items", () => {
    const { create, list, account, now } = getLibs();

    create({
      description: "Active",
      amount: -100,
      accountId: account.id,
      frequency: "weekly",
      nextDate: "2026-05-01",
      type: "bill",
      isActive: true,
      createdAt: now,
    });

    create({
      description: "Inactive",
      amount: -50,
      accountId: account.id,
      frequency: "yearly",
      nextDate: "2026-06-01",
      type: "rent",
      isActive: false,
      createdAt: now,
    });

    const result = list();
    expect(result).toHaveLength(1);
    expect(result[0].description).toBe("Active");
  });

  it("getRecurring returns item by id", () => {
    const { create, get, account, now } = getLibs();

    const created = create({
      description: "Rent",
      amount: -2000,
      accountId: account.id,
      frequency: "monthly",
      nextDate: "2026-05-01",
      type: "rent",
      isActive: true,
      createdAt: now,
    });

    const found = get(created.id);
    expect(found).toBeDefined();
    expect(found!.description).toBe("Rent");
    expect(found!.amount).toBe(-2000);
  });

  it("getRecurring returns undefined for non-existent id", () => {
    const { get } = getLibs();
    expect(get(999)).toBeUndefined();
  });

  it("updateRecurring updates specified fields", () => {
    const { create, update, account, now } = getLibs();

    const created = create({
      description: "Gym",
      amount: -50,
      accountId: account.id,
      frequency: "monthly",
      nextDate: "2026-05-01",
      type: "subscription",
      isActive: true,
      createdAt: now,
    });

    const updated = update(created.id, {
      amount: -55,
      nextDate: "2026-06-01",
    });

    expect(updated.amount).toBe(-55);
    expect(updated.nextDate).toBe("2026-06-01");
    expect(updated.description).toBe("Gym");
  });

  it("deleteRecurring soft-deletes by setting isActive to false", () => {
    const { create, del, list, get, account, now } = getLibs();

    const created = create({
      description: "ToDelete",
      amount: -100,
      accountId: account.id,
      frequency: "monthly",
      nextDate: "2026-05-01",
      type: "bill",
      isActive: true,
      createdAt: now,
    });

    const deleted = del(created.id);
    expect(deleted.isActive).toBe(false);

    expect(list()).toHaveLength(0);

    const still = get(created.id);
    expect(still).toBeDefined();
    expect(still!.isActive).toBe(false);
  });

  it("listRecurring returns empty array when no items", () => {
    const { list } = getLibs();
    expect(list()).toEqual([]);
  });
});
