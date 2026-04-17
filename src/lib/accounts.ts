import { eq } from "drizzle-orm";
import { db as defaultDb } from "@/db";
import { accounts } from "@/db/schema";
import type { SQLiteInsertValue } from "drizzle-orm/sqlite-core";

type Db = typeof defaultDb;
type NewAccount = SQLiteInsertValue<typeof accounts>;

export function createAccount(data: NewAccount, db: Db = defaultDb) {
  return db.insert(accounts).values(data).returning().get();
}

export function listAccounts(db: Db = defaultDb) {
  return db.select().from(accounts).where(eq(accounts.isActive, true)).all();
}

export function getAccount(id: number, db: Db = defaultDb) {
  return db.select().from(accounts).where(eq(accounts.id, id)).get();
}

export function updateAccount(id: number, data: Partial<Omit<NewAccount, "id">>, db: Db = defaultDb) {
  return db.update(accounts).set(data).where(eq(accounts.id, id)).returning().get();
}

export function deleteAccount(id: number, db: Db = defaultDb) {
  return db.update(accounts).set({ isActive: false }).where(eq(accounts.id, id)).returning().get();
}
