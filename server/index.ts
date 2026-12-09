/**
 * server/index.ts — Express backend
 * SmartAgri Analyze (supports both root / and subpath e.g. /agri via BASE_PATH)
 */
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import authRouter from './routes/auth.js';
import adminRouter from './routes/admin.js';
import analysisRouter from './routes/analysis.js';
import exportRouter from './routes/export.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);

const PORT = parseInt(process.env.PORT || '3000', 10);
const BASE_PATH = (process.env.BASE_PATH || '').replace(/\/+$/, '');

// ── Subpath Mounting (e.g. /agri under CloudLinux Passenger) ──
if (BASE_PATH) {
  app.use((req, res, next) => {
    if (req.url === BASE_PATH) {
      return res.redirect(301, `${BASE_PATH}/`);
    }
    if (req.url.startsWith(`${BASE_PATH}/`) || req.url.startsWith(`${BASE_PATH}?`)) {
      req.url = req.url.slice(BASE_PATH.length) || '/';
    }
    next();
  });
}

// ── CORS ─────────────────────────────────────────────────────
const clientOrigin = process.env.CLIENT_ORIGIN;
app.use(cors(clientOrigin
  ? { origin: clientOrigin.split(',').map(s => s.trim()), credentials: true }
  : { origin: false }));

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// ── هدرهای امنیتی پایه ───────────────────────────────────────
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});

// ── API Routes ───────────────────────────────────────────────
app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);
app.use('/api/analysis', analysisRouter);
app.use('/api/export', exportRouter);

// ── Health Check ─────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    app: 'smartagri-analyze',
    version: '2.0.0',
    basePath: BASE_PATH || '/',
    node: process.version,
    timestamp: new Date().toISOString(),
  });
});

// ── 404 برای مسیرهای ناشناختهٔ API (نه HTML صفحه) ──────────────
app.use('/api', (_req, res) => {
  res.status(404).json({ success: false, error: 'مسیر API یافت نشد.' });
});

// ── کتاب منبع دیجیتال (اختیاری؛ فقط در صورت وجود پوشه روی دیسک فعال می‌شود) ──
const bookPath = path.join(__dirname, '..', 'کتاب منبع');
if (fs.existsSync(bookPath)) {
  const bookStatic = express.static(bookPath, { maxAge: '1d' });
  app.use('/book', bookStatic);
  app.use(encodeURI('/کتاب منبع'), bookStatic);
  app.use('/کتاب منبع', bookStatic);
}

// ── Static Files (SPA) ───────────────────────────────────────
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath, { maxAge: '1h' }));
app.get('*', (_req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

// ── Error handler ────────────────────────────────────────────
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('server error:', err);
  if (res.headersSent) return;
  res.status(500).json({ success: false, error: 'خطای داخلی سرور.' });
});

// ── Start ────────────────────────────────────────────────────
if (process.env.NO_LISTEN !== '1') {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🌱 SmartAgri server running on port ${PORT} (basePath=${BASE_PATH || '/'})`);
  });
}

export default app;
