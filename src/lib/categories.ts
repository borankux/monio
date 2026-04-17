import { eq, asc } from "drizzle-orm";
import { db as defaultDb } from "@/db";
import { categories } from "@/db/schema";
import type { SQLiteInsertValue, SQLiteUpdateSetSource } from "drizzle-orm/sqlite-core";

type Db = typeof defaultDb;
type NewCategory = SQLiteInsertValue<typeof categories>;
type CategoryUpdate = Partial<SQLiteUpdateSetSource<typeof categories>>;

export type Category = typeof categories.$inferSelect;

export interface CategoryTreeNode extends Category {
  children: CategoryTreeNode[];
}

export function createCategory(data: NewCategory, db: Db = defaultDb) {
  return db.insert(categories).values(data).returning().get();
}

export function listCategories(db: Db = defaultDb): CategoryTreeNode[] {
  const all = db
    .select()
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder), asc(categories.name))
    .all();

  return buildTree(all);
}

export function listCategoriesFlat(db: Db = defaultDb) {
  return db
    .select()
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder), asc(categories.name))
    .all();
}

export function getCategory(id: number, db: Db = defaultDb) {
  return db.select().from(categories).where(eq(categories.id, id)).get();
}

export function updateCategory(
  id: number,
  data: CategoryUpdate,
  db: Db = defaultDb
) {
  return db
    .update(categories)
    .set(data)
    .where(eq(categories.id, id))
    .returning()
    .get();
}

export function deleteCategory(id: number, db: Db = defaultDb) {
  return db
    .update(categories)
    .set({ isActive: false })
    .where(eq(categories.id, id))
    .returning()
    .get();
}

function buildTree(flat: Category[]): CategoryTreeNode[] {
  const map = new Map<number, CategoryTreeNode>();
  const roots: CategoryTreeNode[] = [];

  for (const cat of flat) {
    map.set(cat.id, { ...cat, children: [] });
  }

  for (const cat of flat) {
    const node = map.get(cat.id)!;
    if (cat.parentId && map.has(cat.parentId)) {
      map.get(cat.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}
