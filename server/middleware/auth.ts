/**
 * middleware/auth.ts
 * احراز هویت کاربران/دانشجویان (JWT HMAC) و مدیر سیستم (ADMIN_TOKEN)
 */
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

/** احراز هویت پنل مدیریت با ADMIN_TOKEN */
export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) {
    res.status(503).json({
      success: false,
      error: 'پنل مدیریت در این نسخه غیرفعال است. متغیر محیطی ADMIN_TOKEN تنظیم نشده است.',
    });
    return;
  }
  const token = extractBearer(req);
  if (!token || token !== expected) {
    res.status(401).json({ success: false, error: 'رمز مدیریت (ADMIN_TOKEN) نامعتبر است.' });
    return;
  }
  next();
}
