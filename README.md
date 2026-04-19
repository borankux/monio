<div align="center">

# Monio

**Open-Source AI-Powered Personal Finance Dashboard**

[![GitHub stars](https://img.shields.io/github/stars/borankux/monio?style=social)](https://github.com/borankux/monio/stargazers)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org/)
[![SQLite](https://img.shields.io/badge/SQLite-powered-003B57)](https://sqlite.org/)

[English](#features) · [中文介绍](#monio-是什么) · [Report Bug](https://github.com/borankux/monio/issues) · [Request Feature](https://github.com/borankux/monio/issues)

---

*A personal finance tool for people who'd rather talk to AI than open a spreadsheet.*

Manage expenses, track debts, analyze spending, and get financial insights — through natural language, CLI, or REST API.

</div>

## Why Monio?

- **No manual entry** — Tell your AI "I spent 45 on lunch" and it's logged
- **No cloud dependency** — All data stays local in SQLite
- **No subscription** — Free, open-source, self-hosted
- **No vendor lock-in** — REST API + CSV import/export for everything
- **Works offline** — Full dashboard, CLI, and API without internet

## Features

| Feature | Description |
|---------|-------------|
| **Dashboard** | Health score, net worth trend, cashflow warning, quick entry |
| **Wallet** | All accounts with balances, credit card usage tracking |
| **Transactions** | Full CRUD with filtering and CSV import (Alipay, WeChat Pay, bank statements) |
| **Analysis** | Interactive charts with time range selectors and category breakdown |
| **Debt Roadmap** | Avalanche/snowball payoff strategies with per-debt toggles |
| **Spending Insights** | Auto-detected subscriptions, fixed expenses, frequent payees |
| **Payment Calendar** | Payday-to-payday cycle view with income and bills |
| **CLI (`fin`)** | Quick expense logging, status check, CSV import, transfers |
| **Claude Code Skill** | Native AI integration for natural language finance management |
| **REST API** | Full CRUD for accounts, transactions, debts, and 10+ insight endpoints |

## Monio 是什么？

Monio 是一个开源的个人财务仪表盘，专为 AI 工作流设计。

不用记账，不用打开 Excel。直接跟 AI 说"午饭花了 45"就行。

- 本地运行，数据不上传（SQLite）
- 支持 CLI、REST API、Claude Code 三种操作方式
- 支持支付宝、微信账单 CSV 导入
- 债务还款路线图（雪崩法/雪球法）
- 自动识别订阅、固定支出、高频收款方

## Tech Stack

| Layer | Tech |
|-------|------|
| Framework | [Next.js 16](https://nextjs.org/) (App Router) |
| Database | SQLite via better-sqlite3 |
| ORM | Drizzle ORM |
| Charts | Recharts |
| Styling | Tailwind CSS v4 |
| UI | Glassmorphism dark theme |
| AI | Claude Code Skill + REST API |

## Getting Started

```bash
# Clone
git clone https://github.com/borankux/monio.git
cd monio

# Install
npm install

# Setup database
npm run db:generate
npm run db:migrate

# Run
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## AI Agent Integration

### Claude Code

Monio includes a built-in Claude Code skill:

```bash
cp skills/fin.md ~/.claude/skills/fin/SKILL.md
```

Then just talk naturally:

```
You: "我今天午饭花了 45 块"
Claude: *logs the expense via fin CLI*

You: "我还有多少钱？"
Claude: *runs fin status and gives you a summary*

You: "帮我导入支付宝账单"
Claude: *imports CSV via API*
```

### CLI (`fin`)

```bash
# Quick expense log
fin log "午餐 盒马 45"
fin log "打车去公司 28"
fin log "工资到账 25000"

# Status overview — net worth, days to payday, freedom day
fin status

# Import CSV bank statements
fin import alipay.csv --account 1

# Transfer between accounts
fin transfer 500 --from 1 --to 2
```

### REST API

All data is accessible via REST API — use it with any AI agent or tool:

```bash
# Accounts
GET    /api/accounts
POST   /api/accounts

# Transactions (with filtering)
GET    /api/transactions?type=expense&categoryId=5&dateFrom=2026-04-01&search=盒马
POST   /api/transactions
POST   /api/transactions/import        # CSV import
POST   /api/transactions/transfer      # Account transfer

# Categories
GET    /api/categories

# Debts
GET    /api/debts

# Insights
GET    /api/insights/dashboard          # Full dashboard data
GET    /api/insights/net-worth          # Net worth breakdown
GET    /api/insights/health-score       # Financial health score
GET    /api/insights/cashflow-warning   # "Can I survive until payday?"
GET    /api/insights/debt-roadmap       # Debt payoff roadmap
GET    /api/insights/spending           # Spending by category
GET    /api/insights/recurring          # Auto-detected subscriptions
```

## Project Structure

```
src/
├── app/
│   ├── page.tsx              # Dashboard
│   ├── wallet/               # Account balances
│   ├── transactions/         # Transaction list + filters
│   ├── analysis/             # Charts with time range selectors
│   ├── debts/                # Debt management
│   ├── recurring/            # Subscription insights
│   └── api/                  # REST API routes
├── components/               # UI components
├── db/                       # Drizzle schema + connection
├── lib/                      # Business logic + financial calculations
├── cli/fin.ts                # CLI tool
└── skills/fin.md             # Claude Code skill
```

## Roadmap

- [ ] User authentication
- [ ] AI chat interface (use without Claude Code)
- [ ] Mobile responsive design
- [ ] Multi-currency support
- [ ] Budget planning & alerts

## Contributing

Contributions are welcome! Feel free to open an issue or submit a pull request.

## License

[MIT](LICENSE) © 2026

---

<div align="center">

**If you find Monio useful, please consider giving it a star!**

[![Star History Chart](https://api.star-history.com/svg?repos=borankux/monio&type=Date)](https://star-history.com/#borankux/monio&Date)

</div>
