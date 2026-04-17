import { eq } from "drizzle-orm";
import { db } from "@/db";
import { accounts } from "@/db/schema";
import type { SQLiteInsertValue } from "drizzle-orm/sqlite-core";

type NewAccount = SQLiteInsertValue<typeof accounts>;

export async function createAccount(data: NewAccount) {
  return db.insert(accounts).values(data).returning().get();
}

export async function listAccounts() {
  return db.select().from(accounts).where(eq(accounts.isActive, true)).all();
}

export async function getAccount(id: number) {
  return db.select().from(accounts).where(eq(accounts.id, id)).get();
}

export async function updateAccount(id: number, data: Partial<Omit<NewAccount, "id">>) {
  return db.update(accounts).set(data).where(eq(accounts.id, id)).returning().get();
}

export async function deleteAccount(id: number) {
  return db.update(accounts).set({ isActive: false }).where(eq(accounts.id, id)).returning().get();
}
