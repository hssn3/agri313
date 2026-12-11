/**
 * routes/auth.ts — مرحلهٔ ۱: حذف ورود با رمز، ثبت‌نام، کیف‌پول و سیستم توکن دانشجویان.
 * دسترسی کاربران در حالت آزاد است؛ احراز هویت کاربران در آینده بر اساس نیاز تعریف می‌شود.
 * پنل مدیریت جدا از این مسیرها و با REQUIRE_ADMIN_AUTH کنترل می‌شود.
 */
import { Router, type Request, type Response } from 'express';
import { getSettings } from '../store/db.js';

const router = Router();

const DISABLED_MESSAGE = 'ورود، ثبت‌نام و سیستم توکن کاربران در این نسخه غیرفعال است.';

/** GET /api/auth/status — دسترسی آزاد؛ بدون کاربر و بدون هزینهٔ توکن */
router.get('/status', (_req: Request, res: Response) => {
  const settings = getSettings();
  res.json({
    success: true,
    data: {
      isAuthenticated: false,
      mode: 'open',
      trialTokens: 0,
      tokenCostAnalysis: 0,
      tokenCostExcel: 0,
      supportContact: settings.supportContact,
      user: null,
      message: 'سیستم در حالت دسترسی آزاد است.',
    },
  });
});

/** POST /api/auth/register — غیرفعال */
router.post('/register', (_req: Request, res: Response) => {
  res.status(410).json({ success: false, error: DISABLED_MESSAGE });
});

/** POST /api/auth/login — غیرفعال */
router.post('/login', (_req: Request, res: Response) => {
  res.status(410).json({ success: false, error: DISABLED_MESSAGE });
});

/** POST /api/auth/redeem — غیرفعال */
router.post('/redeem', (_req: Request, res: Response) => {
  res.status(410).json({ success: false, error: DISABLED_MESSAGE });
});

/** POST /api/auth/consume — هیچ توکنی کسر نمی‌شود */
router.post('/consume', (req: Request, res: Response) => {
  const action = req.body?.action === 'excel' ? 'excel' : 'analysis';
  res.json({ success: true, data: { consumed: 0, action, user: null } });
});

/** POST /api/auth/logout */
router.post('/logout', (_req: Request, res: Response) => {
  res.json({ success: true, message: 'خروج موفق.' });
});

export default router;