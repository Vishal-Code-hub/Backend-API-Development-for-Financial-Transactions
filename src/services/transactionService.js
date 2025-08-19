import { withClient } from '../db.js';

export async function deposit({ accountId, amount, category }) {
  return withClient(async (client) => {
    try {
      await client.query('BEGIN');
      const { rows } = await client.query('select id, balance from accounts where id=$1 for update', [accountId]);
      if (rows.length === 0) throw Object.assign(new Error('Account not found'), { status: 404 });
      const newBal = Number(rows[0].balance) + amount;
      await client.query('update accounts set balance=$1 where id=$2', [newBal, accountId]);
      const ins = await client.query(
        'insert into transactions(account_id, type, amount, category) values($1,$2,$3,$4) returning *',
        [accountId, 'deposit', amount, category || null]
      );
      await client.query('COMMIT');
      return { balance: newBal, transaction: ins.rows[0] };
    } catch (e) {
      await client.query('ROLLBACK'); throw e;
    }
  });
}

export async function withdraw({ accountId, amount, category }) {
  return withClient(async (client) => {
    try {
      await client.query('BEGIN');
      const { rows } = await client.query('select id, balance from accounts where id=$1 for update', [accountId]);
      if (rows.length === 0) throw Object.assign(new Error('Account not found'), { status: 404 });
      const bal = Number(rows[0].balance);
      if (bal < amount) throw Object.assign(new Error('Insufficient funds'), { status: 400 });
      const newBal = bal - amount;
      await client.query('update accounts set balance=$1 where id=$2', [newBal, accountId]);
      const ins = await client.query(
        'insert into transactions(account_id, type, amount, category) values($1,$2,$3,$4) returning *',
        [accountId, 'withdraw', amount, category || null]
      );
      await client.query('COMMIT');
      return { balance: newBal, transaction: ins.rows[0] };
    } catch (e) {
      await client.query('ROLLBACK'); throw e;
    }
  });
}

export async function transfer({ fromAccountId, toAccountId, amount, category }) {
  return withClient(async (client) => {
    try {
      await client.query('BEGIN');
      // Lock both accounts deterministically to avoid deadlocks
      const aIds = [fromAccountId, toAccountId].sort();
      const { rows } = await client.query(
        `select id, user_id, balance from accounts where id = any($1) for update`,
        [aIds]
      );
      if (rows.length !== 2) throw Object.assign(new Error('One or both accounts not found'), { status: 404 });
      const from = rows.find(r => r.id === fromAccountId);
      const to = rows.find(r => r.id === toAccountId);
      if (Number(from.balance) < amount) throw Object.assign(new Error('Insufficient funds'), { status: 400 });

      const newFrom = Number(from.balance) - amount;
      const newTo = Number(to.balance) + amount;

      await client.query('update accounts set balance=$1 where id=$2', [newFrom, fromAccountId]);
      await client.query('update accounts set balance=$1 where id=$2', [newTo, toAccountId]);

      const outTx = await client.query(
        `insert into transactions(account_id, type, amount, category, counterparty_account_id)
         values($1,'transfer_out',$2,$3,$4) returning *`,
        [fromAccountId, amount, category || 'transfer', toAccountId]
      );
      const inTx = await client.query(
        `insert into transactions(account_id, type, amount, category, counterparty_account_id)
         values($1,'transfer_in',$2,$3,$4) returning *`,
        [toAccountId, amount, category || 'transfer', fromAccountId]
      );

      await client.query('COMMIT');
      return { fromBalance: newFrom, toBalance: newTo, transactions: { out: outTx.rows[0], in: inTx.rows[0] } };
    } catch (e) {
      await client.query('ROLLBACK'); throw e;
    }
  });
}

export async function listTransactions({ accountId, limit=20, offset=0 }) {
  return withClient(async (client) => {
    const { rows } = await client.query(
      `select id, account_id, type, amount, category, counterparty_account_id, created_at
       from transactions where account_id=$1
       order by created_at desc
       limit $2 offset $3`, [accountId, limit, offset]
    );
    return rows;
  });
}

export async function summaryByUser({ userId, from, to }) {
  return withClient(async (client) => {
    const params = [userId];
    let timeFilter = '';
    if (from) { params.push(from); timeFilter += ` and t.created_at >= $${params.length}`; }
    if (to) { params.push(to); timeFilter += ` and t.created_at <= $${params.length}`; }

    const { rows } = await client.query(
      `select coalesce(t.category,'uncategorized') as category,
              sum(case when t.type in ('deposit','transfer_in') then t.amount else 0 end) as inflow,
              sum(case when t.type in ('withdraw','transfer_out') then t.amount else 0 end) as outflow
         from transactions t
         join accounts a on a.id = t.account_id
        where a.user_id = $1 ${timeFilter}
        group by 1
        order by 1 asc`,
      params
    );

    const totals = rows.reduce((acc, r) => {
      acc.inflow += Number(r.inflow); acc.outflow += Number(r.outflow); return acc;
    }, { inflow: 0, outflow: 0 });

    return { totals, byCategory: rows };
  });
}
