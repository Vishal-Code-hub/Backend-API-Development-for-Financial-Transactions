import { Router } from 'express';
import { deposit, withdraw, transfer, listTransactions } from '../services/transactionService.js';
import { depositSchema, withdrawSchema, transferSchema, listTxSchema } from '../validation.js';
import { cache } from '../cache.js';

const router = Router();

router.post('/deposit', async (req, res, next) => {
  try {
    const data = depositSchema.parse(req.body);
    const result = await deposit(data);
    // Invalidate summary cache for the owning user by pattern if supported; simple approach: delete known keys if provided
    await maybeInvalidateSummary(result.transaction.account_id);
    res.status(201).json(result);
  } catch (e) { next(e); }
});

router.post('/withdraw', async (req, res, next) => {
  try {
    const data = withdrawSchema.parse(req.body);
    const result = await withdraw(data);
    await maybeInvalidateSummary(result.transaction.account_id);
    res.status(201).json(result);
  } catch (e) { next(e); }
});

router.post('/transfer', async (req, res, next) => {
  try {
    const data = transferSchema.parse(req.body);
    const result = await transfer(data);
    await maybeInvalidateSummary(data.fromAccountId);
    await maybeInvalidateSummary(data.toAccountId);
    res.status(201).json(result);
  } catch (e) { next(e); }
});

router.get('/', async (req, res, next) => {
  try {
    const data = listTxSchema.parse(req.query);
    const rows = await listTransactions(data);
    res.json({ data: rows, paging: { limit: data.limit, offset: data.offset } });
  } catch (e) { next(e); }
});

async function maybeInvalidateSummary(accountId) {
  // Best-effort: remove cached summaries by userId derived from account user
  // This keeps cache code simple; in real system we'd track keys better.
  // Here, we fetch userId once and delete a known key.
  try {
    // Avoid import cycle by querying directly
    const { withClient } = await import('../db.js');
    await withClient(async (client) => {
      const { rows } = await client.query('select user_id from accounts where id=$1', [accountId]);
      if (rows.length) {
        const userId = rows[0].user_id;
        const key = `summary:${userId}`;
        await cache.del(key);
      }
    });
  } catch {}
}

export default router;
