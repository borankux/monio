import { sqliteTable, text, integer, real, index } from "drizzle-orm/sqlite-core";

export const accounts = sqliteTable("accounts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  type: text("type", { enum: ["checking", "savings", "credit_card", "cash", "wallet"] }).notNull(),
  balance: real("balance").notNull().default(0),
  creditLimit: real("credit_limit"),
  icon: text("icon"),
  color: text("color"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  notes: text("notes"),
});

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  type: text("type", { enum: ["income", "expense", "transfer"] }).notNull(),
  parentId: integer("parent_id").references((): any => categories.id),
  icon: text("icon"),
  color: text("color"),
  budgetMonthly: real("budget_monthly"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
});

export const transactions = sqliteTable("transactions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  accountId: integer("account_id").notNull().references(() => accounts.id),
  categoryId: integer("category_id").references(() => categories.id),
  amount: real("amount").notNull(),
  type: text("type", { enum: ["income", "expense", "transfer"] }).notNull(),
  description: text("description"),
  payee: text("payee"),
  date: text("date").notNull(),
  source: text("source").notNull().default("manual"),
  transferPairId: integer("transfer_pair_id"),
  notes: text("notes"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  index("idx_transactions_account_date").on(table.accountId, table.date),
  index("idx_transactions_category").on(table.categoryId),
  index("idx_transactions_date").on(table.date),
]);

export const recurring = sqliteTable("recurring", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  description: text("description").notNull(),
  amount: real("amount").notNull(),
  accountId: integer("account_id").notNull().references(() => accounts.id),
  categoryId: integer("category_id").references(() => categories.id),
  frequency: text("frequency", { enum: ["monthly", "weekly", "yearly"] }).notNull(),
  nextDate: text("next_date").notNull(),
  monthlyDueDay: integer("monthly_due_day"),
  type: text("type", { enum: ["salary", "rent", "subscription", "bill"] }).notNull(),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

export const debts = sqliteTable("debts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  type: text("type", { enum: ["loan", "credit_card", "personal_debt"] }).notNull(),
  totalAmount: real("total_amount").notNull(),
  remaining: real("remaining").notNull(),
  interestRate: real("interest_rate"),
  monthlyPayment: real("monthly_payment").notNull(),
  monthlyDueDay: integer("monthly_due_day"),
  startDate: text("start_date").notNull(),
  freedomDate: text("freedom_date"),
  accountId: integer("account_id").references(() => accounts.id),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  notes: text("notes"),
});

export const goals = sqliteTable("goals", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  targetAmount: real("target_amount").notNull(),
  savedAmount: real("saved_amount").notNull().default(0),
  targetDate: text("target_date"),
  priority: text("priority", { enum: ["low", "medium", "high"] }).notNull().default("medium"),
  status: text("status", { enum: ["want", "saving", "bought", "cancelled"] }).notNull().default("want"),
  notes: text("notes"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

export const dailyBudgets = sqliteTable("daily_budgets", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull().unique(),
  allowance: real("allowance").notNull(),
  balance: real("balance").notNull(),
  daysToPayday: integer("days_to_payday").notNull(),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  index("idx_daily_budgets_date").on(table.date),
]);

export const rawLogs = sqliteTable("raw_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  rawText: text("raw_text").notNull(),
  timestamp: text("timestamp").notNull(),
  processed: integer("processed", { mode: "boolean" }).notNull().default(false),
  transactionId: integer("transaction_id").references(() => transactions.id),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});
