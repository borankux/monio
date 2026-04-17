import { describe, it, expect } from "vitest";
import { createTestDb } from "./setup";
import { createAccount } from "@/lib/accounts";
import {
  createDebt,
  listDebts,
  getDebt,
  updateDebt,
  deleteDebt,
} from "@/lib/debts";

describe("debts lib", () => {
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
      create: (d: Parameters<typeof createDebt>[0]) => createDebt(d, db),
      list: () => listDebts(db),
      get: (id: number) => getDebt(id, db),
      update: (id: number, d: Parameters<typeof updateDebt>[1]) => updateDebt(id, d, db),
      del: (id: number) => deleteDebt(id, db),
    };
  }

  it("createDebt inserts a new debt", () => {
    const { create, now } = getLibs();

    const debt = create({
      name: "Student Loan",
      type: "loan",
      totalAmount: 50000,
      remaining: 35000,
      interestRate: 4.5,
      monthlyPayment: 500,
      monthlyDueDay: 15,
      startDate: "2020-01-01",
      freedomDate: "2030-01-01",
      accountId: null,
      isActive: true,
      notes: "Federal student loan",
    });

    expect(debt.id).toBe(1);
    expect(debt.name).toBe("Student Loan");
    expect(debt.type).toBe("loan");
    expect(debt.totalAmount).toBe(50000);
    expect(debt.remaining).toBe(35000);
    expect(debt.interestRate).toBe(4.5);
    expect(debt.monthlyPayment).toBe(500);
    expect(debt.monthlyDueDay).toBe(15);
    expect(debt.notes).toBe("Federal student loan");
  });

  it("createDebt with minimal fields", () => {
    const { create, account } = getLibs();

    const debt = create({
      name: "Credit Card",
      type: "credit_card",
      totalAmount: 5000,
      remaining: 2000,
      monthlyPayment: 200,
      startDate: "2025-01-01",
      accountId: account.id,
      isActive: true,
    });

    expect(debt.interestRate).toBeNull();
    expect(debt.monthlyDueDay).toBeNull();
    expect(debt.freedomDate).toBeNull();
    expect(debt.notes).toBeNull();
  });

  it("listDebts returns only active debts", () => {
    const { create, list, now } = getLibs();

    create({
      name: "Active Debt",
      type: "personal_debt",
      totalAmount: 1000,
      remaining: 500,
      monthlyPayment: 100,
      startDate: "2025-01-01",
      isActive: true,
    });

    create({
      name: "Inactive Debt",
      type: "loan",
      totalAmount: 2000,
      remaining: 1000,
      monthlyPayment: 200,
      startDate: "2025-01-01",
      isActive: false,
    });

    const result = list();
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Active Debt");
  });

  it("getDebt returns debt by id", () => {
    const { create, get } = getLibs();

    const created = create({
      name: "Car Loan",
      type: "loan",
      totalAmount: 20000,
      remaining: 15000,
      monthlyPayment: 400,
      startDate: "2024-06-01",
      isActive: true,
    });

    const found = get(created.id);
    expect(found).toBeDefined();
    expect(found!.name).toBe("Car Loan");
    expect(found!.remaining).toBe(15000);
  });

  it("getDebt returns undefined for non-existent id", () => {
    const { get } = getLibs();
    expect(get(999)).toBeUndefined();
  });

  it("updateDebt updates specified fields", () => {
    const { create, update } = getLibs();

    const created = create({
      name: "Mortgage",
      type: "loan",
      totalAmount: 300000,
      remaining: 280000,
      interestRate: 3.5,
      monthlyPayment: 1500,
      startDate: "2023-01-01",
      isActive: true,
    });

    const updated = update(created.id, {
      remaining: 275000,
      notes: "Extra payment this month",
    });

    expect(updated.remaining).toBe(275000);
    expect(updated.notes).toBe("Extra payment this month");
    expect(updated.name).toBe("Mortgage");
    expect(updated.totalAmount).toBe(300000);
  });

  it("deleteDebt soft-deletes by setting isActive to false", () => {
    const { create, del, list, get } = getLibs();

    const created = create({
      name: "ToDelete",
      type: "personal_debt",
      totalAmount: 500,
      remaining: 100,
      monthlyPayment: 50,
      startDate: "2025-01-01",
      isActive: true,
    });

    const deleted = del(created.id);
    expect(deleted.isActive).toBe(false);

    expect(list()).toHaveLength(0);

    const still = get(created.id);
    expect(still).toBeDefined();
    expect(still!.isActive).toBe(false);
  });

  it("listDebts returns empty array when no debts", () => {
    const { list } = getLibs();
    expect(list()).toEqual([]);
  });
});
