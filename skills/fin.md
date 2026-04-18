---
name: fin
description: Monio CLI — manage accounts, log expenses, check financial status, import CSV, transfer between accounts. Triggers on finance-related commands and spending/money tracking.
---

# Monio CLI (fin)

Manage your personal finances through the `fin` CLI. All data stored locally in SQLite.

## Prerequisites

- The Next.js dev server must be running: `npm run dev`
- The `fin` CLI is invoked via `npm run fin` or `npx tsx src/cli/fin.ts`

## When to Use

Use this skill when the user wants to:
- Log a quick expense or income ("记录午餐 45", "log expense", "花了30")
- Check financial status ("我还有多少钱", "fin status", "财务状况")
- Import bank statements ("导入账单", "import CSV")
- Transfer between accounts ("转账", "transfer")
- Create/manage accounts, categories, debts, goals
- Ask about spending patterns or budget

## Commands

### Quick Log
```bash
fin log "午餐 盒马 45"
fin log "打车去公司 28"
fin log "工资到账 25000"
```

### Status Overview
```bash
fin status
```
Shows: Net worth, days to payday, max daily spend, freedom day, account/debt breakdown.

### Import CSV
```bash
fin import ~/Downloads/alipay.csv --account 1
```

### Transfer
```bash
fin transfer 500 --from 1 --to 2
```

## Direct API Access

For operations not covered by the CLI, call the REST API directly:

```bash
# Accounts
curl -s http://localhost:3000/api/accounts | jq
curl -X POST http://localhost:3000/api/accounts -H 'Content-Type: application/json' -d '{"name":"招商银行","type":"checking","balance":12450}'

# Transactions
curl -s 'http://localhost:3000/api/transactions?dateFrom=2026-04-01&dateTo=2026-04-30' | jq
curl -X POST http://localhost:3000/api/transactions -H 'Content-Type: application/json' -d '{"accountId":1,"amount":-45,"type":"expense","description":"午餐","payee":"盒马","date":"2026-04-18","source":"manual"}'

# Categories
curl -s http://localhost:3000/api/categories | jq

# Insights
curl -s http://localhost:3000/api/insights/net-worth | jq
curl -s http://localhost:3000/api/insights/days-to-payday | jq
curl -s http://localhost:3000/api/insights/freedom-day | jq
curl -s 'http://localhost:3000/api/insights/spending?from=2026-04-01&to=2026-04-30' | jq
curl -s 'http://localhost:3000/api/insights/cashflow?months=6' | jq
curl -s http://localhost:3000/api/insights/cashflow-warning | jq
curl -s http://localhost:3000/api/insights/health-score | jq

# Debts
curl -s http://localhost:3000/api/debts | jq

# Goals
curl -s http://localhost:3000/api/goals | jq
```

## API Response Examples

### fin status
```
  Net Worth:  ¥18,377.57  (Virtual: ¥0)
  Days to payday: 29 days  |  Daily budget: ¥392.34
  Freedom Day: 2027-03

  Accounts:
    工商银行储蓄卡 (checking): ¥12,345.67
    微信钱包 (digital): ¥1,234.56

  Debts:
    赵丽借款: ¥25,000
```

### Spending Breakdown
```json
{
  "categories": [
    { "name": "餐饮", "total": 2340, "percentage": 28.5 },
    { "name": "房租", "total": 4781, "percentage": 58.1 }
  ],
  "total": 8221
}
```
