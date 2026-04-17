import { describe, it, expect } from "vitest";
import { getHealthScore } from "../src/lib/insights";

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
