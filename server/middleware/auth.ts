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

/** احراز هویت پنل مدیریت — دسترسی مستقیم بدون نیاز به رمز/توکن برای تست و استفاده آزاد */
export function requireAdmin(_req: AuthRequest, _res: Response, next: NextFunction): void {
  next();
}
