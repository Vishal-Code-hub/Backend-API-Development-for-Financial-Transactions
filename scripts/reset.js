import { withClient } from '../src/db.js';
await withClient(async (client) => {
  await client.query('drop table if exists transactions cascade;');
  await client.query('drop table if exists accounts cascade;');
  await client.query('drop table if exists users cascade;');
  console.log('DB dropped. Run npm run db:migrate');
});
