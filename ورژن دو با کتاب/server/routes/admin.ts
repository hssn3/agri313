/**
 * routes/admin.ts — پنل مدیریت (حداقلی و صادقانه)
 * هیچ پایگاه داده‌ای در این نسخه وجود ندارد؛ بنابراین:
 *  - فهرست کاربران خالی است و صریحاً همین را برمی‌گرداند
 *  - عملیات نوشتن (PUT/DELETE) با 501 پاسخ می‌دهد تا کاربر فکر نکند ذخیره شده
 */
import { Router, type Request, type Response } from 'express';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(requireAdmin);

/** GET /api/admin/users */
router.get('/users', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: [],
    message: 'در این نسخه کاربران در پایگاه داده ذخیره نمی‌شوند؛ تحلیل‌ها محلی و بدون حساب کاربری است.',
  });
});

/** GET /api/admin/stats */
router.get('/stats', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      totalUsers: 0,
      activeUsers: 0,
      totalAnalyses: 0,
      systemVersion: '1.2.0',
      storage: 'localStorage (سمت مرورگر)',
    },
  });
});

/** PUT /api/admin/users/:id */
router.put('/users/:id', (_req: Request, res: Response) => {
  res.status(501).json({ success: false, error: 'مدیریت کاربران در این نسخه پیاده‌سازی نشده است.' });
});

/** DELETE /api/admin/users/:id */
router.delete('/users/:id', (_req: Request, res: Response) => {
  res.status(501).json({ success: false, error: 'مدیریت کاربران در این نسخه پیاده‌سازی نشده است.' });
});

export default router;
