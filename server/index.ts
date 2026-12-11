/**
 * server/index.ts — Express backend
 * SmartAgri Analyze (supports both root / and subpath e.g. /agri via BASE_PATH)
 */
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import authRouter from './routes/auth.js';
import adminRouter from './routes/admin.js';
import analysisRouter from './routes/analysis.js';
import exportRouter from './routes/export.js';
import { recordAnalysis } from './store/db.js';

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

// ── فشرده‌سازی سبک Gzip برای فایل‌های حجیم JS/CSS/HTML/JSON (بهبود سرعت موبایل) ──
const gzipCache = new Map<string, { mtimeMs: number; buf: Buffer; contentType: string }>();
const GZIP_MIME: Record<string, string> = {
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function sendGzippedStatic(baseDir: string, maxAgeSec: number): express.RequestHandler {
  return (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const ae = String(req.headers['accept-encoding'] || '');
    if (!ae.includes('gzip')) return next();
    let reqPath = req.path;
    if (reqPath === '/' || reqPath === '') reqPath = '/index.html';
    const ext = path.extname(reqPath).toLowerCase();
    const contentType = GZIP_MIME[ext];
    if (!contentType) return next();
    let decodedPath: string;
    try {
      decodedPath = decodeURIComponent(reqPath);
    } catch {
      return next();
    }
    const fullPath = path.resolve(baseDir, '.' + decodedPath);
    if (!fullPath.startsWith(path.resolve(baseDir) + path.sep)) return next();
    try {
      const st = fs.statSync(fullPath);
      if (!st.isFile() || st.size < 1024) return next();
      const cached = gzipCache.get(fullPath);
      let gzBuf: Buffer;
      if (cached && cached.mtimeMs === st.mtimeMs) {
        gzBuf = cached.buf;
      } else {
        gzBuf = zlib.gzipSync(fs.readFileSync(fullPath), { level: 6 });
        if (gzipCache.size > 80) gzipCache.clear();
        gzipCache.set(fullPath, { mtimeMs: st.mtimeMs, buf: gzBuf, contentType });
      }
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader(
        'Cache-Control',
        ext === '.html' ? 'no-cache, no-store, must-revalidate' : `public, max-age=${maxAgeSec}`,
      );
      res.setHeader('Content-Length', String(gzBuf.length));
      if (req.method === 'HEAD') return res.status(200).end();
      return res.status(200).send(gzBuf);
    } catch {
      return next();
    }
  };
}

// ── API Routes ───────────────────────────────────────────────
app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);
app.use('/api/analysis', analysisRouter);
app.use('/api/export', exportRouter);

// ── شمارندهٔ تحلیل (بدون توکن و بدون اطلاعات کاربر) ──────────
app.post('/api/stats/analysis', (_req, res) => {
  try {
    const totalAnalyses = recordAnalysis();
    res.json({ success: true, data: { totalAnalyses } });
  } catch (err: any) {
    console.error('[stats] recordAnalysis failed:', err);
    res.status(500).json({ success: false, error: 'ثبت تحلیل انجام نشد.' });
  }
});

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
  const bookGz = sendGzippedStatic(bookPath, 86400);
  const bookStatic = express.static(bookPath, {
    maxAge: '1d',
    setHeaders(res, filePath) {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      }
    },
  });
  app.use('/book', bookGz, bookStatic);
  app.use(encodeURI('/کتاب منبع'), bookGz, bookStatic);
  app.use('/کتاب منبع', bookGz, bookStatic);
}

// ── Static Files (SPA) ───────────────────────────────────────
const distPath = path.join(__dirname, '..', 'dist');
app.use(sendGzippedStatic(distPath, 3600));
app.use(express.static(distPath, {
  maxAge: '1h',
  setHeaders(res, filePath) {
    if (filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    } else if (filePath.includes(`${path.sep}assets${path.sep}`) || filePath.includes(`${path.sep}fonts${path.sep}`)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
  },
}));
app.use('/assets', (_req, res) => {
  res.status(404).end();
});
app.get('*', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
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
