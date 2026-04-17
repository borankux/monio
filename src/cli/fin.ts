#!/usr/bin/env node
/**
 * fin - CLI tool for Frank Finance API
 *
 * Usage:
 *   fin log "午餐 盒马 45"          Quick capture
 *   fin status                      Status overview
 *   fin import <file> --account <id> Import CSV
 *   fin transfer <amount> --from <id> --to <id>  Transfer between accounts
 */

const API_BASE = "http://localhost:3000";

// ── Helpers ──────────────────────────────────────────────────────────────────

function exit(msg: string, code = 1): never {
  console.error(`Error: ${msg}`);
  process.exit(code);
}

function fmt(n: number): string {
  return n.toLocaleString("zh-CN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

async function api(
  method: string,
  path: string,
  body?: Record<string, unknown>
): Promise<unknown> {
  const url = `${API_BASE}${path}`;
  const init: RequestInit = {
    method,
    headers: { "Content-Type": "application/json" },
  };
  if (body) {
    init.body = JSON.stringify(body);
  }
  const res = await fetch(url, init);
  const data = await res.json();
  if (!res.ok) {
    const err = (data as { error?: string }).error || `HTTP ${res.status}`;
    exit(err);
  }
  return data;
}

// ── Arg parsing ──────────────────────────────────────────────────────────────

interface ParsedArgs {
  command: string;
  positional: string[];
  flags: Record<string, string>;
}

function parseArgs(argv: string[]): ParsedArgs {
  const positional: string[] = [];
  const flags: Record<string, string> = {};

  let i = 0;
  while (i < argv.length) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        flags[key] = next;
        i += 2;
      } else {
        flags[key] = "true";
        i += 1;
      }
    } else {
      positional.push(arg);
      i += 1;
    }
  }

  return { command: positional[0] || "", positional: positional.slice(1), flags };
}

// ── Commands ─────────────────────────────────────────────────────────────────

async function cmdLog(text: string): Promise<void> {
  if (!text) exit("Usage: fin log \"<text>\"");

  const result = await api("POST", "/api/logs", {
    rawText: text,
    timestamp: new Date().toISOString(),
  }) as { id?: number; rawText?: string; timestamp?: string };

  console.log(`Logged #${result.id}: ${result.rawText}`);
}

async function cmdStatus(): Promise<void> {
  const data = await api("GET", "/api/insights/dashboard") as {
    netWorth: {
      netWorth: number;
      virtualWealth: number;
      accounts: { id: number; name: string; type: string; balance: number }[];
      debts: { id: number; name: string; remaining: number }[];
    };
    daysToPayday: {
      daysToPayday: number;
      nextPayDate: string;
      remainingBalance: number;
      maxDailySpend: number;
    };
    freedomDay: {
      freedomDate: string;
      debts: { name: string; remaining: number; monthsLeft: number; payoffDate: string }[];
    };
  };

  const { netWorth, daysToPayday, freedomDay } = data;

  // Net worth line
  console.log(`\n  Net Worth:  ¥${fmt(netWorth.netWorth)}  (Virtual: ¥${fmt(netWorth.virtualWealth)})`);

  // Payday line
  console.log(
    `  Days to payday: ${daysToPayday.daysToPayday} days  |  Daily budget: ¥${fmt(daysToPayday.maxDailySpend)}`
  );

  // Freedom day line
  console.log(`  Freedom Day: ${freedomDay.freedomDate}`);

  // Account breakdown
  if (netWorth.accounts.length > 0) {
    console.log("\n  Accounts:");
    for (const a of netWorth.accounts) {
      const bal = a.balance >= 0 ? `¥${fmt(a.balance)}` : `-¥${fmt(Math.abs(a.balance))}`;
      console.log(`    ${a.name} (${a.type}): ${bal}`);
    }
  }

  // Debt breakdown
  if (netWorth.debts.length > 0) {
    console.log("\n  Debts:");
    for (const d of netWorth.debts) {
      console.log(`    ${d.name}: ¥${fmt(d.remaining)}`);
    }
  }

  console.log();
}

async function cmdImport(file: string, accountId: string): Promise<void> {
  if (!file) exit("Usage: fin import <file.csv> --account <id>");
  if (!accountId) exit("--account <id> is required");

  const fs = await import("node:fs");
  const path = await import("node:path");

  const resolved = path.resolve(file);
  if (!fs.existsSync(resolved)) {
    exit(`File not found: ${resolved}`);
  }

  const csvText = fs.readFileSync(resolved, "utf-8");

  const result = await api("POST", "/api/transactions/import", {
    csvText,
    accountId: Number(accountId),
  }) as { imported?: number; errors?: Array<{ row: number; error: string }> };

  if (result.imported !== undefined) {
    console.log(`Imported ${result.imported} transactions.`);
  }

  if (result.errors && result.errors.length > 0) {
    console.log(`Errors (${result.errors.length}):`);
    for (const e of result.errors) {
      console.log(`  Row ${e.row}: ${e.error}`);
    }
  }
}

async function cmdTransfer(amount: string, flags: Record<string, string>): Promise<void> {
  const from = flags.from;
  const to = flags.to;

  if (!amount) exit("Usage: fin transfer <amount> --from <id> --to <id>");
  if (!from) exit("--from <id> is required");
  if (!to) exit("--to <id> is required");

  const numAmount = Number(amount);
  if (isNaN(numAmount) || numAmount <= 0) {
    exit("Amount must be a positive number");
  }

  const result = await api("POST", "/api/transactions/transfer", {
    fromAccountId: Number(from),
    toAccountId: Number(to),
    amount: numAmount,
    date: new Date().toISOString().slice(0, 10),
  }) as { id?: number };

  console.log(`Transfer #${result.id}: ¥${fmt(numAmount)} from account ${from} to account ${to}`);
}

// ── Usage ────────────────────────────────────────────────────────────────────

function printUsage(): void {
  console.log(`
  fin - Frank Finance CLI

  Commands:
    log "<text>"                        Quick capture a raw log entry
    status                              Show financial status overview
    import <file.csv> --account <id>    Import CSV transactions
    transfer <amount> --from <id> --to <id>  Transfer between accounts

  Examples:
    fin log "午餐 盒马 45"
    fin status
    fin import alipay.csv --account 1
    fin transfer 500 --from 1 --to 2
  `);
}

// ── Main ─────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));

  switch (args.command) {
    case "log":
      await cmdLog(args.positional.join(" "));
      break;
    case "status":
      await cmdStatus();
      break;
    case "import":
      await cmdImport(args.positional[0], args.flags.account);
      break;
    case "transfer":
      await cmdTransfer(args.positional[0], args.flags);
      break;
    case "":
      printUsage();
      break;
    default:
      exit(`Unknown command: ${args.command}\nRun "fin" without arguments for usage.`);
  }
}

main().catch((err) => {
  exit(err instanceof Error ? err.message : String(err));
});
