import express from 'express';
import morgan from 'morgan';
import helmet from 'helmet';
import cors from 'cors';
import dotenv from 'dotenv';
dotenv.config();
const app = express();

import transactionsRouter from './routes/transactions.js';
import summaryRouter from './routes/summary.js';
import { errorHandler, notFound } from './middleware/errors.js';

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.get('/health', (_req, res) => res.json({ ok: true }));

app.use('/api/transactions', transactionsRouter);
app.use('/api/summary', summaryRouter);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 4000;
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => console.log(`API listening on :${PORT}`));
}
export default app;
