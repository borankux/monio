import { eq } from "drizzle-orm";
import { db as defaultDb } from "@/db";
import { goals } from "@/db/schema";
import type { SQLiteInsertValue } from "drizzle-orm/sqlite-core";

type Db = typeof defaultDb;
type NewGoal = SQLiteInsertValue<typeof goals>;

export function createGoal(data: NewGoal, db: Db = defaultDb) {
  return db.insert(goals).values(data).returning().get();
}

export function listGoals(db: Db = defaultDb) {
  return db.select().from(goals).all();
}

export function getGoal(id: number, db: Db = defaultDb) {
  return db.select().from(goals).where(eq(goals.id, id)).get();
}

export function updateGoal(
  id: number,
  data: Partial<Omit<NewGoal, "id">>,
  db: Db = defaultDb
) {
  return db.update(goals).set(data).where(eq(goals.id, id)).returning().get();
}

export function deleteGoal(id: number, db: Db = defaultDb) {
  return db.delete(goals).where(eq(goals.id, id)).returning().get();
}
