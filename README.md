# Financial Transactions API

Fast, reliable backend for deposits, withdrawals, transfers, and summaries.
Built with Node.js, Express, PostgreSQL (optimized with indexes), and optional Redis caching.
Includes Jest unit and integration tests.

## Quickstart

### 1) With Docker (recommended)
```bash
docker compose up -d
cp .env.example .env
# if needed, adjust .env (PORT, DATABASE_URL, REDIS_URL)
npm install
npm run db:migrate
npm run dev
```

### 2) Without Docker
- Install PostgreSQL and Redis locally.
- Create DB `fin_db` (or update `DATABASE_URL` in `.env`).
```bash
cp .env.example .env
npm install
npm run db:migrate
npm run dev
```

## API Endpoints

- **POST /api/transactions/deposit**
  - body: `{ "accountId": "<uuid>", "amount": 100.50, "category": "salary" }`
- **POST /api/transactions/withdraw**
  - body: `{ "accountId": "<uuid>", "amount": 20.00, "category": "food" }`
- **POST /api/transactions/transfer**
  - body: `{ "fromAccountId": "<uuid>", "toAccountId": "<uuid>", "amount": 50.00, "category": "transfer" }`
- **GET /api/transactions?accountId=<uuid>&limit=20&offset=0**
- **GET /api/summary?userId=<uuid>&from=2025-01-01&to=2025-12-31**
  - Returns totals by category and overall.

## Testing
```bash
npm test
```

## Notes
- Uses SQL transactions with `FOR UPDATE` row locking for safe balance updates.
- Indexed queries speed up listing and summaries.
- Summary responses cached by user for 60s; writes invalidate relevant cache keys.
