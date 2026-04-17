import { describe, it, expect } from "vitest";
import { createTestDb } from "./setup";
import {
  createCategory,
  listCategories,
  listCategoriesFlat,
  getCategory,
  updateCategory,
  deleteCategory,
} from "@/lib/categories";

describe("categories lib", () => {
  function getLibs() {
    const { db } = createTestDb();
    return {
      db,
      create: (d: Parameters<typeof createCategory>[0]) =>
        createCategory(d, db),
      list: () => listCategories(db),
      listFlat: () => listCategoriesFlat(db),
      get: (id: number) => getCategory(id, db),
      update: (id: number, d: Parameters<typeof updateCategory>[1]) =>
        updateCategory(id, d, db),
      del: (id: number) => deleteCategory(id, db),
    };
  }

  it("createCategory inserts a new category", () => {
    const { create } = getLibs();

    const cat = create({
      name: "Food",
      type: "expense",
      isActive: true,
    });

    expect(cat.id).toBe(1);
    expect(cat.name).toBe("Food");
    expect(cat.type).toBe("expense");
    expect(cat.isActive).toBe(true);
  });

  it("createCategory sets defaults correctly", () => {
    const { create } = getLibs();

    const cat = create({
      name: "Salary",
      type: "income",
      isActive: true,
    });

    expect(cat.sortOrder).toBe(0);
    expect(cat.isActive).toBe(true);
    expect(cat.parentId).toBeNull();
    expect(cat.icon).toBeNull();
    expect(cat.color).toBeNull();
    expect(cat.budgetMonthly).toBeNull();
  });

  it("createCategory with all optional fields", () => {
    const { create } = getLibs();

    const cat = create({
      name: "Groceries",
      type: "expense",
      parentId: null,
      icon: "shopping-cart",
      color: "#FF5733",
      budgetMonthly: 3000,
      sortOrder: 1,
      isActive: true,
    });

    expect(cat.name).toBe("Groceries");
    expect(cat.icon).toBe("shopping-cart");
    expect(cat.color).toBe("#FF5733");
    expect(cat.budgetMonthly).toBe(3000);
    expect(cat.sortOrder).toBe(1);
  });

  it("createCategory with parentId creates a subcategory", () => {
    const { create, get } = getLibs();

    const parent = create({
      name: "Food",
      type: "expense",
      isActive: true,
    });

    const child = create({
      name: "Groceries",
      type: "expense",
      parentId: parent.id,
      isActive: true,
    });

    expect(child.parentId).toBe(parent.id);

    const found = get(child.id);
    expect(found).toBeDefined();
    expect(found!.parentId).toBe(parent.id);
  });

  it("listCategories returns only active categories", () => {
    const { create, listFlat } = getLibs();

    create({ name: "Active", type: "expense", isActive: true });
    create({ name: "Inactive", type: "income", isActive: false });

    const result = listFlat();
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Active");
  });

  it("listCategories returns empty array when no categories", () => {
    const { list } = getLibs();

    const result = list();
    expect(result).toEqual([]);
  });

  it("listCategories builds a tree from parent-child relationships", () => {
    const { create, list } = getLibs();

    const food = create({ name: "Food", type: "expense", isActive: true });
    const groceries = create({
      name: "Groceries",
      type: "expense",
      parentId: food.id,
      isActive: true,
    });
    const dining = create({
      name: "Dining",
      type: "expense",
      parentId: food.id,
      isActive: true,
    });
    const salary = create({ name: "Salary", type: "income", isActive: true });

    const tree = list();

    // Two root nodes: Food (expense) and Salary (income)
    expect(tree).toHaveLength(2);

    // Find Food in roots
    const foodNode = tree.find((n) => n.name === "Food")!;
    expect(foodNode).toBeDefined();
    expect(foodNode.children).toHaveLength(2);
    expect(foodNode.children.map((c) => c.name).sort()).toEqual([
      "Dining",
      "Groceries",
    ]);

    // Salary has no children
    const salaryNode = tree.find((n) => n.name === "Salary")!;
    expect(salaryNode.children).toHaveLength(0);
  });

  it("listCategories handles nested subcategories (depth > 1)", () => {
    const { create, list } = getLibs();

    const food = create({ name: "Food", type: "expense", isActive: true });
    const dining = create({
      name: "Dining",
      type: "expense",
      parentId: food.id,
      isActive: true,
    });
    const fastFood = create({
      name: "Fast Food",
      type: "expense",
      parentId: dining.id,
      isActive: true,
    });

    const tree = list();
    expect(tree).toHaveLength(1); // Only Food as root

    const foodNode = tree[0];
    expect(foodNode.children).toHaveLength(1); // Dining
    expect(foodNode.children[0].name).toBe("Dining");
    expect(foodNode.children[0].children).toHaveLength(1); // Fast Food
    expect(foodNode.children[0].children[0].name).toBe("Fast Food");
  });

  it("getCategory returns category by id", () => {
    const { create, get } = getLibs();

    const created = create({
      name: "Transport",
      type: "expense",
      icon: "car",
      isActive: true,
    });

    const found = get(created.id);
    expect(found).toBeDefined();
    expect(found!.name).toBe("Transport");
    expect(found!.icon).toBe("car");
  });

  it("getCategory returns undefined for non-existent id", () => {
    const { get } = getLibs();

    const found = get(999);
    expect(found).toBeUndefined();
  });

  it("updateCategory updates specified fields", () => {
    const { create, update } = getLibs();

    const created = create({
      name: "Food",
      type: "expense",
      isActive: true,
    });

    const updated = update(created.id, {
      name: "Food & Dining",
      icon: "utensils",
      color: "#4CAF50",
      budgetMonthly: 5000,
    });

    expect(updated.name).toBe("Food & Dining");
    expect(updated.icon).toBe("utensils");
    expect(updated.color).toBe("#4CAF50");
    expect(updated.budgetMonthly).toBe(5000);
    expect(updated.type).toBe("expense"); // unchanged
  });

  it("deleteCategory soft-deletes by setting isActive to false", () => {
    const { create, del, listFlat, get } = getLibs();

    const created = create({
      name: "To Delete",
      type: "expense",
      isActive: true,
    });

    const deleted = del(created.id);
    expect(deleted.isActive).toBe(false);

    // Not in active list
    const listed = listFlat();
    expect(listed).toHaveLength(0);

    // Still exists in DB
    const still = get(created.id);
    expect(still).toBeDefined();
    expect(still!.isActive).toBe(false);
  });

  it("deleting a parent does not cascade-delete children", () => {
    const { create, del, listFlat } = getLibs();

    const parent = create({ name: "Food", type: "expense", isActive: true });
    const child = create({
      name: "Groceries",
      type: "expense",
      parentId: parent.id,
      isActive: true,
    });

    del(parent.id);

    // Child is still active
    const active = listFlat();
    expect(active).toHaveLength(1);
    expect(active[0].name).toBe("Groceries");
    expect(active[0].parentId).toBe(parent.id);
  });

  it("sortOrder affects listing order", () => {
    const { create, listFlat } = getLibs();

    create({ name: "Third", type: "expense", sortOrder: 3, isActive: true });
    create({ name: "First", type: "expense", sortOrder: 1, isActive: true });
    create({ name: "Second", type: "expense", sortOrder: 2, isActive: true });

    const result = listFlat();
    expect(result.map((c) => c.name)).toEqual(["First", "Second", "Third"]);
  });
});
