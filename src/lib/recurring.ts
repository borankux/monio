import { eq } from "drizzle-orm";
import { db as defaultDb } from "@/db";
import { recurring } from "@/db/schema";
import type { SQLiteInsertValue, SQLiteUpdateSetSource } from "drizzle-orm/sqlite-core";

type Db = typeof defaultDb;
type NewRecurring = SQLiteInsertValue<typeof recurring>;
type RecurringUpdate = Partial<SQLiteUpdateSetSource<typeof recurring>>;

export function createRecurring(data: NewRecurring, db: Db = defaultDb) {
  return db.insert(recurring).values(data).returning().get();
}

export function listRecurring(db: Db = defaultDb) {
  return db.select().from(recurring).where(eq(recurring.isActive, true)).all();
}

export function getRecurring(id: number, db: Db = defaultDb) {
  return db.select().from(recurring).where(eq(recurring.id, id)).get();
}

export function updateRecurring(
  id: number,
  data: RecurringUpdate,
  db: Db = defaultDb
) {
  return db.update(recurring).set(data).where(eq(recurring.id, id)).returning().get();
}

export function deleteRecurring(id: number, db: Db = defaultDb) {
  return db.update(recurring).set({ isActive: false }).where(eq(recurring.id, id)).returning().get();
}
