import { z } from 'zod';

export const depositSchema = z.object({
  accountId: z.string().uuid(),
  amount: z.number().positive(),
  category: z.string().min(1).max(50).optional()
});

export const withdrawSchema = z.object({
  accountId: z.string().uuid(),
  amount: z.number().positive(),
  category: z.string().min(1).max(50).optional()
});

export const transferSchema = z.object({
  fromAccountId: z.string().uuid(),
  toAccountId: z.string().uuid().refine((v, ctx) => v !== ctx.parent.fromAccountId, 'toAccountId must differ'),
  amount: z.number().positive(),
  category: z.string().min(1).max(50).optional()
});

export const listTxSchema = z.object({
  accountId: z.string().uuid(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0)
});

export const summarySchema = z.object({
  userId: z.string().uuid(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional()
});
