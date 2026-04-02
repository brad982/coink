import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { fileURLToPath } from 'url';
import { dirname, join }  from 'path';
import 'dotenv/config';

import authRoutes         from './routes/auth.js';
import accountRoutes      from './routes/accounts.js';
import transactionRoutes  from './routes/transactions.js';
import choreRoutes        from './routes/chores.js';
import goalRoutes         from './routes/goals.js';
import userRoutes         from './routes/users.js';
import { autoSeed }       from './db/autoSeed.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app  = express();
const PORT = process.env.PORT || 3001;
const PROD = process.env.NODE_ENV === 'production';

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:4173',
    process.env.CLIENT_URL,
  ].filter(Boolean),
  credentials: true,  // required for cookies
}));

app.use(express.json());
app.use(cookieParser());

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth',         authRoutes);
app.use('/api/accounts',     accountRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/chores',       choreRoutes);
app.use('/api/goals',        goalRoutes);
app.use('/api/users',        userRoutes);

// Health check
app.get('/api/health', (_, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

// 404 for unmatched API routes
app.use('/api/*', (_, res) => res.status(404).json({ error: 'Not found' }));

// ─── Serve frontend in production ─────────────────────────────────────────────
if (PROD) {
  const dist = join(__dirname, '../dist');
  app.use(express.static(dist));
  app.get('*', (_, res) => res.sendFile(join(dist, 'index.html')));
}

// ─── Start ────────────────────────────────────────────────────────────────────
autoSeed().then(() => {
  app.listen(PORT, () => {
    console.log(`\n🐷 Coink API running → http://localhost:${PORT}`);
    console.log(`   Health check   → http://localhost:${PORT}/api/health\n`);
  });
});
