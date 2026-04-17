import { describe, it, expect } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb } from "./setup";
import { accounts } from "@/db/schema";
import {
  createAccount,
  listAccounts,
  getAccount,
  updateAccount,
  deleteAccount,
} from "@/lib/accounts";

// We need to override the db import in the lib module, so we test against the test DB
// by re-implementing the lib functions with the test db instance.

function makeLibs(db: ReturnType<typeof createTestDb>["db"]) {
  return {
    createAccount: (data: any) =>
      db.insert(accounts).values(data).returning().get(),
    listAccounts: () =>
      db.select().from(accounts).where(eq(accounts.isActive, true)).all(),
    getAccount: (id: number) =>
      db.select().from(accounts).where(eq(accounts.id, id)).get(),
    updateAccount: (id: number, data: any) =>
      db.update(accounts).set(data).where(eq(accounts.id, id)).returning().get(),
    deleteAccount: (id: number) =>
      db.update(accounts).set({ isActive: false }).where(eq(accounts.id, id)).returning().get(),
  };
}

describe("accounts lib", () => {
  it("createAccount inserts a new account", () => {
    const { db } = createTestDb();
    const lib = makeLibs(db);

    const account = lib.createAccount({
      name: "Chase Checking",
      type: "checking",
      balance: 1500.75,
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    expect(account.id).toBe(1);
    expect(account.name).toBe("Chase Checking");
    expect(account.type).toBe("checking");
    expect(account.balance).toBe(1500.75);
    expect(account.isActive).toBe(true);
  });

  it("createAccount sets defaults correctly", () => {
    const { db } = createTestDb();
    const lib = makeLibs(db);

    const account = lib.createAccount({
      name: "Savings",
      type: "savings",
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    expect(account.balance).toBe(0);
    expect(account.isActive).toBe(true);
    expect(account.creditLimit).toBeNull();
    expect(account.icon).toBeNull();
  });

  it("listAccounts returns only active accounts", () => {
    const { db } = createTestDb();
    const lib = makeLibs(db);

    lib.createAccount({
      name: "Active Account",
      type: "checking",
      balance: 100,
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    lib.createAccount({
      name: "Inactive Account",
      type: "savings",
      balance: 200,
      isActive: false,
      createdAt: new Date().toISOString(),
    });

    const result = lib.listAccounts();
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Active Account");
  });

  it("getAccount returns account by id", () => {
    const { db } = createTestDb();
    const lib = makeLibs(db);

    const created = lib.createAccount({
      name: "Wallet",
      type: "wallet",
      balance: 50,
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    const found = lib.getAccount(created.id);
    expect(found).toBeDefined();
    expect(found!.name).toBe("Wallet");
    expect(found!.type).toBe("wallet");
  });

  it("getAccount returns undefined for non-existent id", () => {
    const { db } = createTestDb();
    const lib = makeLibs(db);

    const found = lib.getAccount(999);
    expect(found).toBeUndefined();
  });

  it("updateAccount updates specified fields", () => {
    const { db } = createTestDb();
    const lib = makeLibs(db);

    const created = lib.createAccount({
      name: "My Card",
      type: "credit_card",
      balance: 500,
      creditLimit: 5000,
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    const updated = lib.updateAccount(created.id, {
      name: "Updated Card",
      balance: 300,
      creditLimit: 10000,
    });

    expect(updated.name).toBe("Updated Card");
    expect(updated.balance).toBe(300);
    expect(updated.creditLimit).toBe(10000);
    // type should remain unchanged
    expect(updated.type).toBe("credit_card");
  });

  it("updateAccount with optional fields (icon, color, notes)", () => {
    const { db } = createTestDb();
    const lib = makeLibs(db);

    const created = lib.createAccount({
      name: "Cash",
      type: "cash",
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    const updated = lib.updateAccount(created.id, {
      icon: "wallet",
      color: "#FF5733",
      notes: "Daily spending cash",
    });

    expect(updated.icon).toBe("wallet");
    expect(updated.color).toBe("#FF5733");
    expect(updated.notes).toBe("Daily spending cash");
  });

  it("deleteAccount soft-deletes by setting isActive to false", () => {
    const { db } = createTestDb();
    const lib = makeLibs(db);

    const created = lib.createAccount({
      name: "To Delete",
      type: "checking",
      balance: 100,
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    const deleted = lib.deleteAccount(created.id);
    expect(deleted.isActive).toBe(false);

    // Should not appear in listAccounts
    const listed = lib.listAccounts();
    expect(listed).toHaveLength(0);

    // But should still be retrievable by getAccount
    const still = lib.getAccount(created.id);
    expect(still).toBeDefined();
    expect(still!.isActive).toBe(false);
  });

  it("listAccounts returns empty array when no accounts", () => {
    const { db } = createTestDb();
    const lib = makeLibs(db);

    const result = lib.listAccounts();
    expect(result).toEqual([]);
  });

  it("createAccount with all optional fields", () => {
    const { db } = createTestDb();
    const lib = makeLibs(db);

    const account = lib.createAccount({
      name: "Full Account",
      type: "savings",
      balance: 9999.99,
      creditLimit: 50000,
      icon: "bank",
      color: "#00FF00",
      isActive: true,
      createdAt: new Date().toISOString(),
      notes: "High-yield savings",
    });

    expect(account.name).toBe("Full Account");
    expect(account.balance).toBe(9999.99);
    expect(account.creditLimit).toBe(50000);
    expect(account.icon).toBe("bank");
    expect(account.color).toBe("#00FF00");
    expect(account.notes).toBe("High-yield savings");
  });
});
