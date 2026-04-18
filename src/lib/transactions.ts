import { eq, and, gte, lte, desc, sql } from "drizzle-orm";
import { db as defaultDb } from "@/db";
import { transactions } from "@/db/schema";
import type { SQLiteInsertValue, SQLiteUpdateSetSource } from "drizzle-orm/sqlite-core";

type Db = typeof defaultDb;
type NewTransaction = SQLiteInsertValue<typeof transactions>;
type TransactionUpdate = Partial<SQLiteUpdateSetSource<typeof transactions>>;

export type Transaction = typeof transactions.$inferSelect;

export interface TransactionFilters {
  accountId?: number;
  categoryId?: number;
  type?: "income" | "expense" | "transfer";
  dateFrom?: string;
  dateTo?: string;
  search?: string;
}

export function createTransaction(data: NewTransaction, db: Db = defaultDb) {
  return db.insert(transactions).values(data).returning().get();
}

export function listTransactions(
  filters: TransactionFilters = {},
  db: Db = defaultDb
) {
  const conditions = [];

  if (filters.accountId !== undefined) {
    conditions.push(eq(transactions.accountId, filters.accountId));
  }
  if (filters.categoryId !== undefined) {
    conditions.push(eq(transactions.categoryId, filters.categoryId));
  }
  if (filters.type !== undefined) {
    conditions.push(eq(transactions.type, filters.type));
  }
  if (filters.dateFrom !== undefined) {
    conditions.push(gte(transactions.date, filters.dateFrom));
  }
  if (filters.dateTo !== undefined) {
    conditions.push(lte(transactions.date, filters.dateTo));
  }
  if (filters.search) {
    const term = `%${filters.search}%`;
    conditions.push(
      sql`(${transactions.payee} LIKE ${term} OR ${transactions.description} LIKE ${term})`
    );
  }

  const query = db
    .select()
    .from(transactions)
    .orderBy(desc(transactions.date), desc(transactions.id));

  if (conditions.length > 0) {
    return query.where(and(...conditions)).all();
  }

  return query.all();
}

export function getTransaction(id: number, db: Db = defaultDb) {
  return db.select().from(transactions).where(eq(transactions.id, id)).get();
}

export function updateTransaction(
  id: number,
  data: TransactionUpdate,
  db: Db = defaultDb
) {
  return db
    .update(transactions)
    .set({ ...data, updatedAt: new Date().toISOString() })
    .where(eq(transactions.id, id))
    .returning()
    .get();
}

export function deleteTransaction(id: number, db: Db = defaultDb) {
  return db
    .delete(transactions)
    .where(eq(transactions.id, id))
    .returning()
    .get();
}

export function createTransfer(
  params: {
    fromAccountId: number;
    toAccountId: number;
    amount: number;
    description?: string;
    date: string;
    categoryId?: number;
    notes?: string;
  },
  db: Db = defaultDb
) {
  const {
    fromAccountId,
    toAccountId,
    amount,
    description,
    date,
    categoryId,
    notes,
  } = params;

  // Insert the "from" transaction first to get its ID
  const fromTx = db
    .insert(transactions)
    .values({
      accountId: fromAccountId,
      categoryId: categoryId ?? null,
      amount: -amount,
      type: "transfer",
      description: description ?? null,
      date,
      source: "manual",
      transferPairId: null,
      notes: notes ?? null,
    })
    .returning()
    .get();

  // Insert the "to" transaction, pointing to the "from" transaction
  const toTx = db
    .insert(transactions)
    .values({
      accountId: toAccountId,
      categoryId: categoryId ?? null,
      amount: amount,
      type: "transfer",
      description: description ?? null,
      date,
      source: "manual",
      transferPairId: fromTx.id,
      notes: notes ?? null,
    })
    .returning()
    .get();

  // Update the "from" transaction to point back to the "to" transaction
  db.update(transactions)
    .set({ transferPairId: toTx.id })
    .where(eq(transactions.id, fromTx.id))
    .run();

  // Return both, with the updated pair IDs
  return {
    from: { ...fromTx, transferPairId: toTx.id },
    to: toTx,
  };
}
