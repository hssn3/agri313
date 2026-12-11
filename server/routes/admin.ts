/**
 * routes/admin.ts — پنل مدیریت (حالت تست: بدون رمز).
 * مدیریت کاربران، رمز و کد توکن حذف شده است و در آینده بر اساس نیاز بازتعریف می‌شود.
 * پنل مدیریت با REQUIRE_ADMIN_AUTH کنترل می‌شود.
 */
import { Router, type Response } from 'express';
import { requireAdmin, type AuthRequest } from '../middleware/auth.js';
import { getAdminStats, updateSettings } from '../store/db.js';

const router = Router();
router.use(requireAdmin);

/** GET /api/admin/stats */
router.get('/stats', (_req: AuthRequest, res: Response) => {
  res.json({
    success: true,
    data: getAdminStats(),
  });
});

/** PATCH /api/admin/settings */
router.patch('/settings', (req: AuthRequest, res: Response) => {
  try {
    const updated = updateSettings(req.body || {});
    res.json({ success: true, data: updated, message: 'تنظیمات سیستم ذخیره شد.' });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err?.message || 'خطا در ذخیره تنظیمات.' });
  }
});

/** مسیرهای کاربران و کدهای توکن حذف شده‌اند. */
router.all(['/users', '/users/*', '/vouchers', '/vouchers/*'], (_req: AuthRequest, res: Response) => {
  res.status(410).json({ success: false, error: 'مدیریت کاربران و کدهای توکن در این نسخه غیرفعال است.' });
});

export default router;