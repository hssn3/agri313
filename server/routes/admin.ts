/**
 * routes/admin.ts — پنل مدیریت فروش، کاربران و تولید کد توکن دانشجویی (محافظت‌شده با ADMIN_TOKEN)
 */
import { Router, type Response } from 'express';
import { requireAdmin, type AuthRequest } from '../middleware/auth.js';
import {
  getAdminStats,
  updateSettings,
  listUsers,
  adminCreateUser,
  adminUpdateUser,
  adminDeleteUser,
  listVouchers,
  generateVouchers,
  deleteVoucher,
} from '../store/db.js';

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

/** GET /api/admin/users */
router.get('/users', (_req: AuthRequest, res: Response) => {
  res.json({
    success: true,
    data: listUsers(),
  });
});

/** POST /api/admin/users */
router.post('/users', (req: AuthRequest, res: Response) => {
  try {
    const user = adminCreateUser(req.body || {});
    res.json({ success: true, data: user, message: 'حساب کاربر ایجاد شد.' });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err?.message || 'خطا در ایجاد کاربر.' });
  }
});

/** PUT /api/admin/users/:id */
router.put('/users/:id', (req: AuthRequest, res: Response) => {
  try {
    const user = adminUpdateUser(String(req.params.id), req.body || {});
    res.json({ success: true, data: user, message: 'اطلاعات کاربر به‌روزرسانی شد.' });
  } catch (err: any) {
    res.status(404).json({ success: false, error: err?.message || 'کاربر یافت نشد.' });
  }
});

/** DELETE /api/admin/users/:id */
router.delete('/users/:id', (req: AuthRequest, res: Response) => {
  const ok = adminDeleteUser(String(req.params.id));
  if (!ok) {
    res.status(404).json({ success: false, error: 'کاربر یافت نشد.' });
    return;
  }
  res.json({ success: true, message: 'کاربر حذف شد.' });
});

/** DELETE /api/admin/users (بدون شناسه) */
router.delete('/users', (_req: AuthRequest, res: Response) => {
  res.status(400).json({ success: false, error: 'شناسه کاربر الزامی است.' });
});

/** GET /api/admin/vouchers */
router.get('/vouchers', (_req: AuthRequest, res: Response) => {
  res.json({
    success: true,
    data: listVouchers(),
  });
});

/** POST /api/admin/vouchers — تولید کد توکن / لایسنس قابل فروش */
router.post('/vouchers', (req: AuthRequest, res: Response) => {
  try {
    const created = generateVouchers(req.body || {});
    res.json({
      success: true,
      data: created,
      message: `${created.length} کد توکن جدید تولید شد.`,
    });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err?.message || 'خطا در تولید کد توکن.' });
  }
});

/** DELETE /api/admin/vouchers/:code */
router.delete('/vouchers/:code', (req: AuthRequest, res: Response) => {
  const ok = deleteVoucher(String(req.params.code));
  if (!ok) {
    res.status(404).json({ success: false, error: 'کد توکن یافت نشد.' });
    return;
  }
  res.json({ success: true, message: 'کد توکن حذف شد.' });
});

export default router;
