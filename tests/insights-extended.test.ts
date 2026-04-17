import { describe, it, expect } from "vitest";
import { getHealthScore, getDebtRoadmap, getPaymentCalendar } from "../src/lib/insights";

describe("getHealthScore", () => {
  it("returns a score between 0 and 100", () => {
    const result = getHealthScore();
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result).toHaveProperty("debtRatio");
    expect(result).toHaveProperty("savingsRate");
    expect(result).toHaveProperty("cashRunway");
    expect(result).toHaveProperty("status");
    expect(["danger", "warning", "ok", "great"]).toContain(result.status);
  });
});

describe("getDebtRoadmap", () => {
  it("returns roadmap with avalanche strategy (highest interest first)", () => {
    const result = getDebtRoadmap("avalanche");
    expect(result).toHaveProperty("debts");
    expect(result).toHaveProperty("totalRemaining");
    expect(result).toHaveProperty("freedomDate");
    expect(result).toHaveProperty("totalRepaid");
    expect(Array.isArray(result.debts)).toBe(true);
    // Avalanche: sorted by interest rate descending
    for (let i = 1; i < result.debts.length; i++) {
      const prev = result.debts[i - 1].interestRate ?? 0;
      const curr = result.debts[i].interestRate ?? 0;
      expect(prev).toBeGreaterThanOrEqual(curr);
    }
  });

  it("returns roadmap with snowball strategy (smallest balance first)", () => {
    const result = getDebtRoadmap("snowball");
    expect(Array.isArray(result.debts)).toBe(true);
    for (let i = 1; i < result.debts.length; i++) {
      expect(result.debts[i - 1].remaining).toBeLessThanOrEqual(
        result.debts[i].remaining
      );
    }
  });
});

describe("getPaymentCalendar", () => {
  it("returns calendar items for a given month", () => {
    const result = getPaymentCalendar("2026-04");
    expect(Array.isArray(result)).toBe(true);
    // Each item should have date and items
    for (const entry of result) {
      expect(entry).toHaveProperty("date");
      expect(entry).toHaveProperty("items");
      expect(entry.date.startsWith("2026-04")).toBe(true);
    }
  });
});
