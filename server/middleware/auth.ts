/**
 * middleware/auth.ts
 * احراز هویت کاربران/دانشجویان (JWT HMAC) و مدیر سیستم (ADMIN_TOKEN)
 */
import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { verifySessionToken, findUserById, toPublicUser, type PublicUser } from '../store/db.js';

export interface AuthRequest extends Request {
  user?: PublicUser;
}

function extractBearer(req: Request): string {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  const xAdmin = req.headers['x-admin-token'];
  if (typeof xAdmin === 'string' && xAdmin.trim()) return xAdmin.trim();
  return '';
}

/** اگر توکن دانشجویی معتبر ارسال شده باشد، اطلاعات کاربر را روی req.user قرار می‌دهد */
export function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  if (token) {
    const claims = verifySessionToken(token);
    if (claims) {
      const dbUser = findUserById(claims.uid);
      if (dbUser && dbUser.isActive) {
        req.user = toPublicUser(dbUser);
      }
    }
  }
  next();
}

/** الزام ورود دانشجو / کاربر */
export function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  optionalAuth(req, res, () => {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'لطفاً ابتدا وارد حساب کاربری خود شوید.' });
      return;
    }
    next();
  });
}

/**
 * احراز هویت پنل مدیریت:
 * - در حالت پیش‌فرض (بدون REQUIRE_ADMIN_AUTH=true) پنل مدیریت برای دسترسی سریع باز است.
 * - با تنظیم REQUIRE_ADMIN_AUTH=true و ADMIN_TOKEN در .env، همه مسیرهای /api/admin با مقایسه زمان‌ثابت محافظت می‌شوند.
 */
export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  const enforce = String(process.env.REQUIRE_ADMIN_AUTH || '').toLowerCase() === 'true';
  const expected = (process.env.ADMIN_TOKEN || '').trim();
  if (!enforce || !expected) {
    next();
    return;
  }
  const provided = extractBearer(req);
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    res.status(401).json({ success: false, error: 'رمز مدیریت (ADMIN_TOKEN) نامعتبر است.' });
    return;
  }
  next();
}
