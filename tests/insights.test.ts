import { describe, it, expect } from "vitest";
import { createTestDb } from "./setup";
import { createAccount } from "@/lib/accounts";
import { createCategory } from "@/lib/categories";
import { createTransaction } from "@/lib/transactions";
import { createDebt } from "@/lib/debts";
import { createRecurring } from "@/lib/recurring";
import {
  getNetWorth,
  getDaysToPayday,
  getFreedomDay,
  getSpendingBreakdown,
  getCashflow,
} from "@/lib/insights";

const NOW_ISO = new Date().toISOString();

function seedAccounts(db: ReturnType<typeof createTestDb>["db"]) {
  const checking = createAccount(
    { name: "Checking", type: "checking", balance: 5000, isActive: true, createdAt: NOW_ISO },
    db
  );
  const savings = createAccount(
    { name: "Savings", type: "savings", balance: 10000, isActive: true, createdAt: NOW_ISO },
    db
  );
  const creditCard = createAccount(
    {
      name: "Visa",
      type: "credit_card",
      balance: 800,
      creditLimit: 5000,
      isActive: true,
      createdAt: NOW_ISO,
    },
    db
  );
  return { checking, savings, creditCard };
}

function seedCategories(db: ReturnType<typeof createTestDb>["db"]) {
  const food = createCategory(
    { name: "Food", type: "expense", isActive: true, sortOrder: 0 },
    db
  );
  const transport = createCategory(
    { name: "Transport", type: "expense", isActive: true, sortOrder: 1 },
    db
  );
  const salary = createCategory(
    { name: "Salary", type: "income", isActive: true, sortOrder: 2 },
    db
  );
  return { food, transport, salary };
}

function seedDebts(db: ReturnType<typeof createTestDb>["db"]) {
  const loan = createDebt(
    {
      name: "Student Loan",
      type: "loan",
      totalAmount: 30000,
      remaining: 12000,
      interestRate: 5.0,
      monthlyPayment: 500,
      startDate: "2020-01-01",
      isActive: true,
    },
    db
  );
  const personal = createDebt(
    {
      name: "Personal Loan",
      type: "personal_debt",
      totalAmount: 5000,
      remaining: 2000,
      interestRate: null,
      monthlyPayment: 400,
      startDate: "2024-01-01",
      isActive: true,
    },
    db
  );
  return { loan, personal };
}

function seedRecurring(db: ReturnType<typeof createTestDb>["db"], accountId: number) {
  const salary = createRecurring(
    {
      description: "Monthly Salary",
      amount: 10000,
      accountId,
      categoryId: null,
      frequency: "monthly",
      nextDate: "2026-05-15",
      monthlyDueDay: 15,
      type: "salary",
      isActive: true,
      createdAt: NOW_ISO,
    },
    db
  );
  const rent = createRecurring(
    {
      description: "Rent",
      amount: -3000,
      accountId,
      categoryId: null,
      frequency: "monthly",
      nextDate: "2026-05-01",
      monthlyDueDay: 1,
      type: "rent",
      isActive: true,
      createdAt: NOW_ISO,
    },
    db
  );
  return { salary, rent };
}

function seedTransactions(
  db: ReturnType<typeof createTestDb>["db"],
  accountId: number,
  foodCatId: number,
  transportCatId: number
) {
  createTransaction(
    {
      accountId,
      categoryId: foodCatId,
      amount: -50,
      type: "expense",
      description: "Groceries",
      date: "2026-04-10",
      source: "manual",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    db
  );
  createTransaction(
    {
      accountId,
      categoryId: foodCatId,
      amount: -30,
      type: "expense",
      description: "Lunch",
      date: "2026-04-11",
      source: "manual",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    db
  );
  createTransaction(
    {
      accountId,
      categoryId: transportCatId,
      amount: -20,
      type: "expense",
      description: "Bus",
      date: "2026-04-12",
      source: "manual",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    db
  );
}

// ── getNetWorth ─────────────────────────────────────────────────────────────

describe("getNetWorth", () => {
  it("calculates net worth as account balances minus debt remaining", () => {
    const { db } = createTestDb();
    seedAccounts(db);
    seedDebts(db);

    const result = getNetWorth(db);

    // 5000 + 10000 + 800 - (12000 + 2000) = 1800
    expect(result.netWorth).toBe(1800);
  });

  it("calculates virtual wealth including available credit", () => {
    const { db } = createTestDb();
    seedAccounts(db);
    seedDebts(db);

    const result = getNetWorth(db);

    // netWorth=1800, credit card: limit=5000, balance=800, available=4200
    // virtualWealth = 1800 + 4200 = 6000
    expect(result.virtualWealth).toBe(6000);
  });

  it("returns account and debt lists", () => {
    const { db } = createTestDb();
    seedAccounts(db);
    seedDebts(db);

    const result = getNetWorth(db);

    expect(result.accounts).toHaveLength(3);
    expect(result.debts).toHaveLength(2);
  });

  it("handles empty state with no accounts or debts", () => {
    const { db } = createTestDb();

    const result = getNetWorth(db);

    expect(result.netWorth).toBe(0);
    expect(result.virtualWealth).toBe(0);
    expect(result.accounts).toHaveLength(0);
    expect(result.debts).toHaveLength(0);
  });

  it("excludes inactive accounts and debts", () => {
    const { db } = createTestDb();
    createAccount(
      { name: "Active", type: "checking", balance: 1000, isActive: true, createdAt: NOW_ISO },
      db
    );
    createAccount(
      { name: "Inactive", type: "savings", balance: 5000, isActive: false, createdAt: NOW_ISO },
      db
    );
    createDebt(
      {
        name: "Inactive Debt",
        type: "loan",
        totalAmount: 10000,
        remaining: 5000,
        interestRate: 3,
        monthlyPayment: 200,
        startDate: "2020-01-01",
        isActive: false,
      },
      db
    );

    const result = getNetWorth(db);
    expect(result.netWorth).toBe(1000);
    expect(result.accounts).toHaveLength(1);
    expect(result.debts).toHaveLength(0);
  });
});

// ── getDaysToPayday ─────────────────────────────────────────────────────────

describe("getDaysToPayday", () => {
  it("finds next salary date and calculates days to payday", () => {
    const { db } = createTestDb();
    const { checking } = seedAccounts(db);
    seedRecurring(db, checking.id);

    const result = getDaysToPayday(db);

    expect(result.daysToPayday).toBeGreaterThan(0);
    expect(result.nextPayDate).toBeDefined();
  });

  it("defaults to 30 days when no salary event exists", () => {
    const { db } = createTestDb();

    const result = getDaysToPayday(db);

    expect(result.daysToPayday).toBeLessThanOrEqual(31);
    expect(result.daysToPayday).toBeGreaterThanOrEqual(29);
  });

  it("calculates remaining balance and max daily spend", () => {
    const { db } = createTestDb();
    const { checking } = seedAccounts(db);
    seedRecurring(db, checking.id);

    const result = getDaysToPayday(db);

    expect(typeof result.remainingBalance).toBe("number");
    expect(typeof result.maxDailySpend).toBe("number");
  });
});

// ── getFreedomDay ───────────────────────────────────────────────────────────

describe("getFreedomDay", () => {
  it("calculates freedom day as latest payoff date", () => {
    const { db } = createTestDb();
    seedDebts(db);

    const result = getFreedomDay(db);

    expect(result.freedomDate).toBeDefined();
    expect(result.debts).toHaveLength(2);
  });

  it("handles debt with no interest (simple division)", () => {
    const { db } = createTestDb();
    createDebt(
      {
        name: "No Interest Debt",
        type: "personal_debt",
        totalAmount: 5000,
        remaining: 2000,
        interestRate: null,
        monthlyPayment: 400,
        startDate: "2024-01-01",
        isActive: true,
      },
      db
    );

    const result = getFreedomDay(db);

    expect(result.debts[0].monthsLeft).toBe(5); // 2000 / 400 = 5
  });

  it("handles debt with interest (amortization)", () => {
    const { db } = createTestDb();
    createDebt(
      {
        name: "Interest Debt",
        type: "loan",
        totalAmount: 30000,
        remaining: 12000,
        interestRate: 5.0,
        monthlyPayment: 500,
        startDate: "2020-01-01",
        isActive: true,
      },
      db
    );

    const result = getFreedomDay(db);

    // With interest, it should be more months than 12000/500=24
    expect(result.debts[0].monthsLeft).toBeGreaterThan(24);
  });

  it("handles already-paid-off debt (remaining <= 0)", () => {
    const { db } = createTestDb();
    createDebt(
      {
        name: "Paid Off",
        type: "loan",
        totalAmount: 1000,
        remaining: 0,
        interestRate: null,
        monthlyPayment: 100,
        startDate: "2020-01-01",
        isActive: true,
      },
      db
    );

    const result = getFreedomDay(db);
    expect(result.debts[0].monthsLeft).toBe(0);
  });

  it("returns today when no debts exist", () => {
    const { db } = createTestDb();

    const result = getFreedomDay(db);
    const today = new Date().toISOString().slice(0, 10);

    expect(result.freedomDate).toBe(today);
    expect(result.debts).toHaveLength(0);
  });
});

// ── getSpendingBreakdown ────────────────────────────────────────────────────

describe("getSpendingBreakdown", () => {
  it("groups expenses by category in date range", () => {
    const { db } = createTestDb();
    const { checking } = seedAccounts(db);
    const { food, transport } = seedCategories(db);
    seedTransactions(db, checking.id, food.id, transport.id);

    const result = getSpendingBreakdown("2026-04-01", "2026-04-30", db);

    expect(result).toHaveLength(2);

    const foodEntry = result.find((r) => r.categoryName === "Food");
    expect(foodEntry).toBeDefined();
    expect(foodEntry!.total).toBe(80); // 50 + 30
    expect(foodEntry!.count).toBe(2);

    const transportEntry = result.find((r) => r.categoryName === "Transport");
    expect(transportEntry).toBeDefined();
    expect(transportEntry!.total).toBe(20);
    expect(transportEntry!.count).toBe(1);
  });

  it("returns empty array when no transactions in range", () => {
    const { db } = createTestDb();

    const result = getSpendingBreakdown("2026-01-01", "2026-01-31", db);
    expect(result).toHaveLength(0);
  });

  it("handles uncategorized transactions", () => {
    const { db } = createTestDb();
    const { checking } = seedAccounts(db);
    createTransaction(
      {
        accountId: checking.id,
        categoryId: null,
        amount: -100,
        type: "expense",
        description: "Mystery",
        date: "2026-04-05",
        source: "manual",
        createdAt: NOW_ISO,
        updatedAt: NOW_ISO,
      },
      db
    );

    const result = getSpendingBreakdown("2026-04-01", "2026-04-30", db);

    expect(result).toHaveLength(1);
    expect(result[0].categoryName).toBe("Uncategorized");
    expect(result[0].total).toBe(100);
  });
});

// ── getCashflow ─────────────────────────────────────────────────────────────

describe("getCashflow", () => {
  it("projects cashflow for N months", () => {
    const { db } = createTestDb();
    const { checking } = seedAccounts(db);
    seedRecurring(db, checking.id);

    const result = getCashflow(3, db);

    expect(result).toHaveLength(3);
    expect(result[0].income).toBe(10000); // salary
    expect(result[0].expenses).toBe(3000); // rent
  });

  it("accumulates projected balance across months", () => {
    const { db } = createTestDb();
    const { checking } = seedAccounts(db);
    seedRecurring(db, checking.id);

    const result = getCashflow(3, db);

    // Month 1: balance starts at 15800 (5000+10000+800), +10000 - 3000 = 22800
    expect(result[0].projectedBalance).toBe(22800);
    // Month 2: 22800 + 10000 - 3000 = 29800
    expect(result[1].projectedBalance).toBe(29800);
  });

  it("returns empty projection for 0 months", () => {
    const { db } = createTestDb();

    const result = getCashflow(0, db);
    expect(result).toHaveLength(0);
  });

  it("handles no recurring events", () => {
    const { db } = createTestDb();
    seedAccounts(db);

    const result = getCashflow(2, db);

    expect(result).toHaveLength(2);
    expect(result[0].income).toBe(0);
    expect(result[0].expenses).toBe(0);
    // Balance stays at 15800 (5000+10000+800)
    expect(result[0].projectedBalance).toBe(15800);
  });
});
