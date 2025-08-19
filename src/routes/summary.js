import { Router } from 'express';
import { summaryByUser } from '../services/transactionService.js';
import { summarySchema } from '../validation.js';
import { cache } from '../cache.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const q = summarySchema.parse(req.query);
    const key = `summary:${q.userId}:${q.from || 'null'}:${q.to || 'null'}`;
    const cached = await cache.get(key);
    if (cached) return res.json({ ...JSON.parse(cached), cached: true });

    const data = await summaryByUser(q);
    await cache.setex(key, 60, JSON.stringify({ data })); // 60s TTL
    res.json({ data, cached: false });
  } catch (e) { next(e); }
});

export default router;
