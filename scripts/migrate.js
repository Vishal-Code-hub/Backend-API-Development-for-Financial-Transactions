import fs from 'fs';
import path from 'path';
import url from 'url';
import { withClient } from '../src/db.js';
const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const sqlPath = path.join(__dirname, '../src/models/schema.sql');
const sql = fs.readFileSync(sqlPath, 'utf-8');
await withClient(async (client) => {
  await client.query(sql);
  console.log('Migration complete');
});
