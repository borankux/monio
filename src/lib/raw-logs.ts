import { eq } from "drizzle-orm";
import { db as defaultDb } from "@/db";
import { rawLogs } from "@/db/schema";
import type { SQLiteInsertValue, SQLiteUpdateSetSource } from "drizzle-orm/sqlite-core";

type Db = typeof defaultDb;
type NewRawLog = SQLiteInsertValue<typeof rawLogs>;
type RawLogUpdate = Partial<SQLiteUpdateSetSource<typeof rawLogs>>;

export interface RawLogFilters {
  processed?: boolean;
}

export function createRawLog(data: NewRawLog, db: Db = defaultDb) {
  return db.insert(rawLogs).values(data).returning().get();
}

export function listRawLogs(
  filters: RawLogFilters = {},
  db: Db = defaultDb
) {
  if (filters.processed !== undefined) {
    return db.select().from(rawLogs).where(eq(rawLogs.processed, filters.processed)).all();
  }
  return db.select().from(rawLogs).all();
}

export function getRawLog(id: number, db: Db = defaultDb) {
  return db.select().from(rawLogs).where(eq(rawLogs.id, id)).get();
}

export function updateRawLog(
  id: number,
  data: RawLogUpdate,
  db: Db = defaultDb
) {
  return db.update(rawLogs).set(data).where(eq(rawLogs.id, id)).returning().get();
}

export function deleteRawLog(id: number, db: Db = defaultDb) {
  return db.delete(rawLogs).where(eq(rawLogs.id, id)).returning().get();
}
