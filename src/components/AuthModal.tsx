import React, { useState } from 'react';
import {
  type StudentUser,
  type AuthSystemStatus,
  loginUser,
  registerUser,
  redeemTokenCode,
  logoutUser,
} from '../services/authStore';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  authStatus: AuthSystemStatus;
  reasonMessage?: string;
  onUserUpdated: (user: StudentUser | null) => void;
}

type AuthTab = 'code' | 'login' | 'register';

export const AuthModal: React.FC<Props> = ({
  isOpen,
  onClose,
  authStatus,
  reasonMessage,
  onUserUpdated,
}) => {
  const [tab, setTab] = useState<AuthTab>('code');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tokenCode, setTokenCode] = useState('');
  const [redeemInput, setRedeemInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!isOpen) return null;

  const user = authStatus.user;

  const handleCodeLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await loginUser({ tokenCode, name });
      onUserUpdated(res.user);
      setTokenCode('');
      setSuccessMsg(`کد اشتراک فعال شد! موجودی فعلی: ${res.user.tokensRemaining === -1 ? 'نامحدود' : res.user.tokensRemaining + ' توکن'}`);
    } catch (err: any) {
      setError(err?.message || 'خطا در فعال‌سازی کد توکن');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await loginUser({ email, password });
      onUserUpdated(res.user);
      setPassword('');
      setSuccessMsg('ورود با موفقیت انجام شد.');
    } catch (err: any) {
      setError(err?.message || 'خطا در ورود');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await registerUser({ name, email, password, voucherCode: tokenCode });
      onUserUpdated(res.user);
      setPassword('');
      setTokenCode('');
      setSuccessMsg('حساب دانشجویی شما با موفقیت ساخته شد!');
    } catch (err: any) {
      setError(err?.message || 'خطا در ثبت‌نام');
    } finally {
      setLoading(false);
    }
  };

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!redeemInput.trim()) return;
    setLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      const updated = await redeemTokenCode(redeemInput);
      onUserUpdated(updated);
      setRedeemInput('');
      setSuccessMsg('کیف‌پول توکن شما با موفقیت شارژ شد!');
    } catch (err: any) {
      setError(err?.message || 'خطا در ثبت کد توکن');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logoutUser();
    onUserUpdated(null);
    setSuccessMsg('');
    setError('');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-lg overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-indigo-700 via-blue-700 to-emerald-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">🎟️</span>
            <div>
              <h3 className="text-base font-black">حساب کاربری و کیف‌پول توکن</h3>
              <p className="text-[11px] text-blue-100">
                سامانه تحلیل آماری طرح‌های آزمایشی — ویژه دانشجویان و پژوهشگران
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-bold"
          >
            ✕
          </button>
        </div>

        <div className="p-6 space-y-5">
          {reasonMessage && (
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 leading-relaxed font-bold">
              ⚠️ {reasonMessage}
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-xs text-red-700 dark:text-red-300 font-bold">
              ❌ {error}
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 font-bold">
              ✅ {successMsg}
            </div>
          )}

          {user ? (
            /* نمای کاربر واردشده و کیف‌پول توکن */
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-base font-black text-slate-800 dark:text-white">{user.name}</p>
                    <p className="text-xs text-slate-400 font-mono">{user.email}</p>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200">
                    {user.planName}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-center">
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900">
                    <p className="text-[11px] text-slate-400">موجودی باقی‌مانده</p>
                    <p className="text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono">
                      {user.tokensRemaining === -1 ? '∞' : user.tokensRemaining}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900">
                    <p className="text-[11px] text-slate-400">مصرف‌شده</p>
                    <p className="text-lg font-black text-slate-700 dark:text-slate-200 font-mono">
                      {user.tokensUsed}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900">
                    <p className="text-[11px] text-slate-400">سقف کل بسته</p>
                    <p className="text-lg font-black text-blue-600 dark:text-blue-400 font-mono">
                      {user.tokensLimit === -1 ? 'نامحدود' : user.tokensLimit}
                    </p>
                  </div>
                </div>
              </div>

              {/* فرم شارژ کد توکن جدید */}
              <form onSubmit={handleRedeem} className="space-y-2.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                  🎟️ شارژ حساب با کد توکن / لایسنس جدید:
                </label>
                <div className="flex gap-2">
                  <input
                    className="input flex-1 font-mono uppercase text-center tracking-wider"
                    dir="ltr"
                    value={redeemInput}
                    onChange={e => setRedeemInput(e.target.value)}
                    placeholder="AGRI-XXXX-XXXX"
                  />
                  <button
                    type="submit"
                    disabled={loading || !redeemInput.trim()}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black disabled:opacity-50"
                  >
                    {loading ? '⏳...' : '+ اعمال کد'}
                  </button>
                </div>
              </form>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-xs font-bold text-red-500 hover:underline"
                >
                  🚪 خروج از حساب کاربری
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 bg-blue-600 text-white rounded-xl text-xs font-black"
                >
                  ادامه کار با نرم‌افزار ←
                </button>
              </div>
            </div>
          ) : (
            /* فرم‌های ورود و ثبت‌نام */
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl text-xs font-bold">
                <button
                  type="button"
                  onClick={() => { setTab('code'); setError(''); }}
                  className={`py-2 rounded-xl transition-colors ${tab === 'code' ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 shadow-sm' : 'text-slate-500'}`}
                >
                  🎟️ ورود با کد توکن
                </button>
                <button
                  type="button"
                  onClick={() => { setTab('register'); setError(''); }}
                  className={`py-2 rounded-xl transition-colors ${tab === 'register' ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-sm' : 'text-slate-500'}`}
                >
                  ✨ ثبت‌نام ({authStatus.trialTokens} هدیه)
                </button>
                <button
                  type="button"
                  onClick={() => { setTab('login'); setError(''); }}
                  className={`py-2 rounded-xl transition-colors ${tab === 'login' ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-sm' : 'text-slate-500'}`}
                >
                  🔑 ورود با رمز
                </button>
              </div>

              {tab === 'code' && (
                <form onSubmit={handleCodeLogin} className="space-y-3">
                  <div>
                    <label className="label">کد توکن / اشتراک خریداری‌شده</label>
                    <input
                      required
                      dir="ltr"
                      className="input font-mono text-center text-base uppercase tracking-widest"
                      value={tokenCode}
                      onChange={e => setTokenCode(e.target.value)}
                      placeholder="AGRI-XXXX-XXXX"
                    />
                  </div>
                  <div>
                    <label className="label">نام و نام خانوادگی دانشجو / پژوهشگر (اختیاری)</label>
                    <input
                      className="input"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="مثال: علی رضایی — دانشجوی کارشناسی ارشد زراعت"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl font-black text-sm shadow-lg hover:opacity-95 disabled:opacity-50"
                  >
                    {loading ? '⏳ در حال بررسی کد...' : '⚡ فعال‌سازی فوری کد توکن'}
                  </button>
                </form>
              )}

              {tab === 'register' && (
                <form onSubmit={handleRegister} className="space-y-3">
                  <div>
                    <label className="label">نام و نام خانوادگی</label>
                    <input
                      required
                      className="input"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="نام کامل شما"
                    />
                  </div>
                  <div>
                    <label className="label">ایمیل یا شماره موبایل</label>
                    <input
                      required
                      dir="ltr"
                      className="input"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="student@ut.ac.ir یا 0912..."
                    />
                  </div>
                  <div>
                    <label className="label">رمز عبور دلخواه (حداقل ۴ کاراکتر)</label>
                    <input
                      required
                      type="password"
                      dir="ltr"
                      className="input"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="••••••"
                    />
                  </div>
                  <div>
                    <label className="label">کد توکن / تخفیف (در صورت داشتن کد لایسنس وارد کنید)</label>
                    <input
                      dir="ltr"
                      className="input font-mono uppercase"
                      value={tokenCode}
                      onChange={e => setTokenCode(e.target.value)}
                      placeholder="اختیاری — AGRI-XXXX-XXXX"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-black text-sm shadow-lg hover:opacity-95 disabled:opacity-50"
                  >
                    {loading ? '⏳ در حال ثبت‌نام...' : `✨ ساخت حساب و دریافت ${authStatus.trialTokens} توکن هدیه`}
                  </button>
                </form>
              )}

              {tab === 'login' && (
                <form onSubmit={handleEmailLogin} className="space-y-3">
                  <div>
                    <label className="label">ایمیل یا شماره موبایل</label>
                    <input
                      required
                      dir="ltr"
                      className="input"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="student@ut.ac.ir"
                    />
                  </div>
                  <div>
                    <label className="label">رمز عبور</label>
                    <input
                      required
                      type="password"
                      dir="ltr"
                      className="input"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="••••••"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl font-black text-sm shadow-lg hover:opacity-95 disabled:opacity-50"
                  >
                    {loading ? '⏳ در حال ورود...' : '🔑 ورود به حساب کاربری'}
                  </button>
                </form>
              )}

              {authStatus.supportContact && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-[11px] text-slate-500 dark:text-slate-400 text-center">
                  💡 {authStatus.supportContact}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
