/**
 * routes/auth.ts — سیستم واقعی ثبت‌نام، ورود، کیف‌پول توکن و فعال‌سازی کد اشتراک دانشجویان
 */
import { Router, type Response } from 'express';
import { optionalAuth, requireAuth, type AuthRequest } from '../middleware/auth.js';
import {
  getSettings,
  registerStudent,
  loginStudent,
  redeemVoucherForUser,
  consumeUserToken,
} from '../store/db.js';

const router = Router();

/** GET /api/auth/status — وضعیت احراز هویت، تنظیمات سیستم و موجودی توکن کاربر */
router.get('/status', optionalAuth, (req: AuthRequest, res: Response) => {
  const settings = getSettings();
  res.json({
    success: true,
    data: {
      isAuthenticated: Boolean(req.user),
      mode: settings.accessMode,
      trialTokens: settings.trialTokens,
      tokenCostAnalysis: settings.tokenCostAnalysis,
      tokenCostExcel: settings.tokenCostExcel,
      supportContact: settings.supportContact,
      user: req.user ?? null,
      message: req.user
        ? `خوش آمدید ${req.user.name}`
        : settings.accessMode === 'token'
          ? 'حالت اشتراک با توکن فعال است (اجرای مثال‌های کتاب و مطالعه کتاب رایگان است).'
          : 'سیستم در حالت دسترسی آزاد است.',
    },
  });
});

/** POST /api/auth/register — ثبت‌نام دانشجو/پژوهشگر + دریافت توکن هدیه یا فعال‌سازی کد خریداری‌شده */
router.post('/register', (req: AuthRequest, res: Response) => {
  try {
    const { name, email, password, voucherCode } = req.body || {};
    const result = registerStudent({ name, email, password, voucherCode });
    res.json({
      success: true,
      data: result,
      message: 'حساب کاربری با موفقیت ساخته شد.',
    });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err?.message || 'خطا در ثبت‌نام.' });
  }
});

/** POST /api/auth/login — ورود با ایمیل/رمز عبور یا ورود سریع با کد توکن (AGRI-...) */
router.post('/login', (req: AuthRequest, res: Response) => {
  try {
    const { email, password, tokenCode, name } = req.body || {};
    const result = loginStudent({ email, password, tokenCode, name });
    res.json({
      success: true,
      data: result,
      message: 'ورود با موفقیت انجام شد.',
    });
  } catch (err: any) {
    res.status(401).json({ success: false, error: err?.message || 'خطا در ورود به حساب.' });
  }
});

/** POST /api/auth/redeem — شارژ کیف‌پول توکن با کد اشتراک خریداری‌شده */
router.post('/redeem', requireAuth, (req: AuthRequest, res: Response) => {
  try {
    const { code } = req.body || {};
    if (!code || typeof code !== 'string') {
      res.status(400).json({ success: false, error: 'لطفاً کد توکن را وارد کنید.' });
      return;
    }
    const updatedUser = redeemVoucherForUser(req.user!.id, code);
    res.json({
      success: true,
      data: { user: updatedUser },
      message: 'کد توکن با موفقیت اعمال شد و موجودی شما شارژ گردید.',
    });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err?.message || 'کد توکن نامعتبر است.' });
  }
});

/** POST /api/auth/consume — بررسی و کسر توکن هنگام تحلیل داده شخصی یا خروجی اکسل */
router.post('/consume', optionalAuth, (req: AuthRequest, res: Response) => {
  const action = req.body?.action === 'excel' ? 'excel' : 'analysis';
  const result = consumeUserToken({
    userId: req.user?.id,
    action,
  });

  if (!result.allowed) {
    res.status(result.code || 402).json({
      success: false,
      error: result.error || 'دسترسی مجاز نیست.',
      data: { user: result.user ?? null },
    });
    return;
  }

  res.json({
    success: true,
    data: {
      consumed: result.consumed,
      user: result.user ?? null,
    },
  });
});

/** POST /api/auth/logout */
router.post('/logout', (_req: AuthRequest, res: Response) => {
  res.json({ success: true, message: 'خروج موفق.' });
});

export default router;
