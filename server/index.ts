/**
 * server/index.ts — Express backend
 * SmartAgri Analyze
 */
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import authRouter from './routes/auth.js';
import adminRouter from './routes/admin.js';
import analysisRouter from './routes/analysis.js';
import exportRouter from './routes/export.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

// ── CORS ─────────────────────────────────────────────────────
// در حالت عادی SPA از همان مبدأ سرو می‌شود و نیازی به CORS نیست.
// فقط اگر CLIENT_ORIGIN صریحاً تنظیم شود (مثلاً اجرای Vite روی پورت دیگر)
// همان مبدأها اجازه می‌گیرند. ترکیب «*» با credentials نامعتبر است.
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
  res.json({ status: 'ok', version: '1.3.0', timestamp: new Date().toISOString() });
});

// ── 404 برای مسیرهای ناشناختهٔ API (نه HTML صفحه) ──────────────
app.use('/api', (_req, res) => {
  res.status(404).json({ success: false, error: 'مسیر API یافت نشد.' });
});

// ── Static Files (SPA) ───────────────────────────────────────
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));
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
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🌱 SmartAgri server running on port ${PORT}`);
});

export default app;
