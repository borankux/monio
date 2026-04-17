import { eq } from "drizzle-orm";
import { db as defaultDb } from "@/db";
import { debts } from "@/db/schema";
import type { SQLiteInsertValue, SQLiteUpdateSetSource } from "drizzle-orm/sqlite-core";

type Db = typeof defaultDb;
type NewDebt = SQLiteInsertValue<typeof debts>;
type DebtUpdate = Partial<SQLiteUpdateSetSource<typeof debts>>;

export function createDebt(data: NewDebt, db: Db = defaultDb) {
  return db.insert(debts).values(data).returning().get();
}

export function listDebts(db: Db = defaultDb) {
  return db.select().from(debts).where(eq(debts.isActive, true)).all();
}

export function getDebt(id: number, db: Db = defaultDb) {
  return db.select().from(debts).where(eq(debts.id, id)).get();
}

export function updateDebt(
  id: number,
  data: DebtUpdate,
  db: Db = defaultDb
) {
  return db.update(debts).set(data).where(eq(debts.id, id)).returning().get();
}

export function deleteDebt(id: number, db: Db = defaultDb) {
  return db.update(debts).set({ isActive: false }).where(eq(debts.id, id)).returning().get();
}
