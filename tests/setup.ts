import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "@/db/schema";

/**
 * Creates an in-memory SQLite database with all tables created via raw SQL
 * matching the Drizzle schema definitions.
 */
export function createTestDb() {
  const sqlite = new Database(":memory:");
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");

  sqlite.exec(`
    CREATE TABLE accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('checking','savings','credit_card','cash','wallet')),
      balance REAL NOT NULL DEFAULT 0,
      credit_limit REAL,
      icon TEXT,
      color TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      notes TEXT
    );

    CREATE TABLE categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income','expense','transfer')),
      parent_id INTEGER REFERENCES categories(id),
      icon TEXT,
      color TEXT,
      budget_monthly REAL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id INTEGER NOT NULL REFERENCES accounts(id),
      category_id INTEGER REFERENCES categories(id),
      amount REAL NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income','expense','transfer')),
      description TEXT,
      payee TEXT,
      date TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'manual',
      transfer_pair_id INTEGER,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX idx_transactions_account_date ON transactions(account_id, date);
    CREATE INDEX idx_transactions_category ON transactions(category_id);
    CREATE INDEX idx_transactions_date ON transactions(date);

    CREATE TABLE recurring (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      account_id INTEGER NOT NULL REFERENCES accounts(id),
      category_id INTEGER REFERENCES categories(id),
      frequency TEXT NOT NULL CHECK(frequency IN ('monthly','weekly','yearly')),
      next_date TEXT NOT NULL,
      monthly_due_day INTEGER,
      type TEXT NOT NULL CHECK(type IN ('salary','rent','subscription','bill')),
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE debts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('loan','credit_card','personal_debt')),
      total_amount REAL NOT NULL,
      remaining REAL NOT NULL,
      interest_rate REAL,
      monthly_payment REAL NOT NULL,
      monthly_due_day INTEGER,
      start_date TEXT NOT NULL,
      freedom_date TEXT,
      account_id INTEGER REFERENCES accounts(id),
      is_active INTEGER NOT NULL DEFAULT 1,
      notes TEXT
    );

    CREATE TABLE goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      target_amount REAL NOT NULL,
      saved_amount REAL NOT NULL DEFAULT 0,
      target_date TEXT,
      priority TEXT NOT NULL DEFAULT 'medium' CHECK(priority IN ('low','medium','high')),
      status TEXT NOT NULL DEFAULT 'want' CHECK(status IN ('want','saving','bought','cancelled')),
      notes TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE raw_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      raw_text TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      processed INTEGER NOT NULL DEFAULT 0,
      transaction_id INTEGER REFERENCES transactions(id),
      created_at TEXT NOT NULL
    );
  `);

  const db = drizzle(sqlite, { schema });
  return { db, sqlite };
}
