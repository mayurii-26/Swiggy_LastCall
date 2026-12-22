/**
 * index.ts — Runway Express server
 *
 * Starts on PORT (default 3001).
 * Vite dev server proxies /api/* and /auth/* to this process.
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { authRouter }    from './routes/auth.js';
import { foodRouter }    from './routes/food.js';
import { imRouter }      from './routes/instamart.js';
import { dineoutRouter } from './routes/dineout.js';
import { activityLog }   from './activityLog.js';
import { getConnectionStatus } from './mcpClient.js';
import { cache } from './cache.js';

const app  = express();
const PORT = Number(process.env.PORT ?? 3001);

// ── Middleware ────────────────────────────────────────────────────────────────

app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:3000'], credentials: true }));
app.use(express.json());

// ── Health ────────────────────────────────────────────────────────────────────

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    useMock:    process.env.USE_MOCK === 'true',
    safeDemoMode: process.env.SAFE_DEMO_MODE !== 'false',
    swiggy:     getConnectionStatus(),
  });
});

// ── Routes ────────────────────────────────────────────────────────────────────

app.use('/auth',        authRouter);
app.use('/api/food',    foodRouter);
app.use('/api/im',      imRouter);
app.use('/api/dineout', dineoutRouter);

// ── MCP activity log (for Demo Controls panel) ────────────────────────────────

app.get('/api/activity', (_req, res) => {
  res.json(activityLog.get(100));
});

app.delete('/api/activity', (_req, res) => {
  activityLog.clear();
  res.json({ ok: true });
});

// ── Demo Controls: safe demo mode toggle ─────────────────────────────────────

app.post('/api/demo/safe-mode', (req, res) => {
  const { enabled } = req.body as { enabled: boolean };
  process.env.SAFE_DEMO_MODE = enabled ? 'true' : 'false';
  res.json({ safeDemoMode: process.env.SAFE_DEMO_MODE !== 'false' });
});

app.get('/api/demo/settings', (_req, res) => {
  res.json({
    useMock:     process.env.USE_MOCK === 'true',
    safeDemoMode: process.env.SAFE_DEMO_MODE !== 'false',
  });
});

app.post('/api/demo/use-mock', (req, res) => {
  const { enabled } = req.body as { enabled: boolean };
  process.env.USE_MOCK = enabled ? 'true' : 'false';
  cache.clear();  // flush cached live data
  res.json({ useMock: process.env.USE_MOCK === 'true' });
});

// ── Start ─────────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`\n🛫  Runway server listening on http://localhost:${PORT}`);
  console.log(`    USE_MOCK    = ${process.env.USE_MOCK ?? 'false'}`);
  console.log(`    SAFE_DEMO   = ${process.env.SAFE_DEMO_MODE ?? 'true'}`);
  console.log(`    Auth status = ${getConnectionStatus().connected ? '✅ Connected' : '⚠️  Not connected (mock fallback active)'}\n`);
});
