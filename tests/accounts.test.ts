import { describe, it, expect } from "vitest";
import { createTestDb } from "./setup";
import {
  createAccount,
  listAccounts,
  getAccount,
  updateAccount,
  deleteAccount,
} from "@/lib/accounts";

describe("accounts lib", () => {
  function getLibs() {
    const { db } = createTestDb();
    return { db, create: (d: Parameters<typeof createAccount>[0]) => createAccount(d, db), list: () => listAccounts(db), get: (id: number) => getAccount(id, db), update: (id: number, d: Parameters<typeof updateAccount>[1]) => updateAccount(id, d, db), del: (id: number) => deleteAccount(id, db) };
  }

  it("createAccount inserts a new account", () => {
    const { create } = getLibs();

    const account = create({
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
    const { create } = getLibs();

    const account = create({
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
    const { create, list } = getLibs();

    create({
      name: "Active Account",
      type: "checking",
      balance: 100,
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    create({
      name: "Inactive Account",
      type: "savings",
      balance: 200,
      isActive: false,
      createdAt: new Date().toISOString(),
    });

    const result = list();
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Active Account");
  });

  it("getAccount returns account by id", () => {
    const { create, get } = getLibs();

    const created = create({
      name: "Wallet",
      type: "wallet",
      balance: 50,
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    const found = get(created.id);
    expect(found).toBeDefined();
    expect(found!.name).toBe("Wallet");
    expect(found!.type).toBe("wallet");
  });

  it("getAccount returns undefined for non-existent id", () => {
    const { get } = getLibs();

    const found = get(999);
    expect(found).toBeUndefined();
  });

  it("updateAccount updates specified fields", () => {
    const { create, update } = getLibs();

    const created = create({
      name: "My Card",
      type: "credit_card",
      balance: 500,
      creditLimit: 5000,
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    const updated = update(created.id, {
      name: "Updated Card",
      balance: 300,
      creditLimit: 10000,
    });

    expect(updated.name).toBe("Updated Card");
    expect(updated.balance).toBe(300);
    expect(updated.creditLimit).toBe(10000);
    expect(updated.type).toBe("credit_card");
  });

  it("updateAccount with optional fields (icon, color, notes)", () => {
    const { create, update } = getLibs();

    const created = create({
      name: "Cash",
      type: "cash",
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    const updated = update(created.id, {
      icon: "wallet",
      color: "#FF5733",
      notes: "Daily spending cash",
    });

    expect(updated.icon).toBe("wallet");
    expect(updated.color).toBe("#FF5733");
    expect(updated.notes).toBe("Daily spending cash");
  });

  it("deleteAccount soft-deletes by setting isActive to false", () => {
    const { create, del, list, get } = getLibs();

    const created = create({
      name: "To Delete",
      type: "checking",
      balance: 100,
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    const deleted = del(created.id);
    expect(deleted.isActive).toBe(false);

    const listed = list();
    expect(listed).toHaveLength(0);

    const still = get(created.id);
    expect(still).toBeDefined();
    expect(still!.isActive).toBe(false);
  });

  it("listAccounts returns empty array when no accounts", () => {
    const { list } = getLibs();

    const result = list();
    expect(result).toEqual([]);
  });

  it("createAccount with all optional fields", () => {
    const { create } = getLibs();

    const account = create({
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
