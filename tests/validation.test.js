import { depositSchema, withdrawSchema, transferSchema } from '../src/validation.js';

test('deposit schema valid', () => {
  const ok = depositSchema.parse({ accountId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', amount: 10, category: 'salary' });
  expect(ok.amount).toBe(10);
});

test('transfer schema invalid when same account', () => {
  expect(() => transferSchema.parse({ fromAccountId:'a'.repeat(36), toAccountId:'a'.repeat(36), amount: 5 }))
    .toThrow();
});
