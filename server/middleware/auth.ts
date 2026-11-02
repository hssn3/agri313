/**
 * middleware/auth.ts
 * احراز هویت سبک بر پایهٔ توکن محیطی.
 * اگر ADMIN_TOKEN تنظیم نشده باشد، مسیرهای مدیریتی به‌طور کامل بسته‌اند (503).
 */
import type { Request, Response, NextFunction } from 'express';

export interface AuthRequest extends Request {
  user?: { id: string; email: string; role: 'admin' | 'user' };
}

/** این پروژه حساب کاربری ندارد؛ تحلیل‌ها کاملاً سمت مرورگر انجام می‌شود. */
export function requireAuth(_req: AuthRequest, _res: Response, next: NextFunction): void {
  next();
}

/** فقط با ADMIN_TOKEN معتبر (Authorization: Bearer …) اجازه می‌دهد. */
export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) {
    res.status(503).json({
      success: false,
      error: 'پنل مدیریت در این نسخه غیرفعال است. برای فعال‌سازی، متغیر محیطی ADMIN_TOKEN را تنظیم کنید.',
    });
    return;
  }
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token || token !== expected) {
    res.status(401).json({ success: false, error: 'دسترسی غیرمجاز.' });
    return;
  }
  next();
}
