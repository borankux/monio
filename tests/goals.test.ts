import { describe, it, expect } from "vitest";
import { createTestDb } from "./setup";
import {
  createGoal,
  listGoals,
  getGoal,
  updateGoal,
  deleteGoal,
} from "@/lib/goals";

describe("goals lib", () => {
  function getLibs() {
    const { db } = createTestDb();
    const now = new Date().toISOString();

    return {
      db,
      now,
      create: (d: Parameters<typeof createGoal>[0]) => createGoal(d, db),
      list: () => listGoals(db),
      get: (id: number) => getGoal(id, db),
      update: (id: number, d: Parameters<typeof updateGoal>[1]) => updateGoal(id, d, db),
      del: (id: number) => deleteGoal(id, db),
    };
  }

  it("createGoal inserts a new goal", () => {
    const { create, now } = getLibs();

    const goal = create({
      name: "Emergency Fund",
      targetAmount: 10000,
      savedAmount: 3000,
      targetDate: "2026-12-31",
      priority: "high",
      status: "saving",
      notes: "6 months expenses",
      createdAt: now,
    });

    expect(goal.id).toBe(1);
    expect(goal.name).toBe("Emergency Fund");
    expect(goal.targetAmount).toBe(10000);
    expect(goal.savedAmount).toBe(3000);
    expect(goal.priority).toBe("high");
    expect(goal.status).toBe("saving");
  });

  it("createGoal sets defaults correctly", () => {
    const { create, now } = getLibs();

    const goal = create({
      name: "New Laptop",
      targetAmount: 2000,
      createdAt: now,
    });

    expect(goal.savedAmount).toBe(0);
    expect(goal.priority).toBe("medium");
    expect(goal.status).toBe("want");
    expect(goal.targetDate).toBeNull();
    expect(goal.notes).toBeNull();
  });

  it("createGoal with all statuses", () => {
    const { create, now } = getLibs();

    const statuses = ["want", "saving", "bought", "cancelled"] as const;
    for (const status of statuses) {
      const goal = create({
        name: `Goal ${status}`,
        targetAmount: 100,
        status,
        createdAt: now,
      });
      expect(goal.status).toBe(status);
    }
  });

  it("listGoals returns all goals", () => {
    const { create, list, now } = getLibs();

    create({ name: "Goal 1", targetAmount: 100, createdAt: now });
    create({ name: "Goal 2", targetAmount: 200, createdAt: now });

    const result = list();
    expect(result).toHaveLength(2);
  });

  it("getGoal returns goal by id", () => {
    const { create, get, now } = getLibs();

    const created = create({
      name: "Vacation",
      targetAmount: 5000,
      savedAmount: 1000,
      status: "saving",
      createdAt: now,
    });

    const found = get(created.id);
    expect(found).toBeDefined();
    expect(found!.name).toBe("Vacation");
    expect(found!.targetAmount).toBe(5000);
  });

  it("getGoal returns undefined for non-existent id", () => {
    const { get } = getLibs();
    expect(get(999)).toBeUndefined();
  });

  it("updateGoal updates specified fields", () => {
    const { create, update, now } = getLibs();

    const created = create({
      name: "Car Down Payment",
      targetAmount: 10000,
      savedAmount: 2000,
      status: "saving",
      priority: "high",
      createdAt: now,
    });

    const updated = update(created.id, {
      savedAmount: 5000,
      status: "saving",
      notes: "Halfway there!",
    });

    expect(updated.savedAmount).toBe(5000);
    expect(updated.notes).toBe("Halfway there!");
    expect(updated.name).toBe("Car Down Payment");
    expect(updated.targetAmount).toBe(10000);
  });

  it("deleteGoal hard-deletes the goal", () => {
    const { create, del, get, list, now } = getLibs();

    const created = create({
      name: "ToDelete",
      targetAmount: 100,
      createdAt: now,
    });

    const deleted = del(created.id);
    expect(deleted.id).toBe(created.id);

    expect(list()).toHaveLength(0);
    expect(get(created.id)).toBeUndefined();
  });

  it("listGoals returns empty array when no goals", () => {
    const { list } = getLibs();
    expect(list()).toEqual([]);
  });
});
