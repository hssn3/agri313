import React, { useState, useEffect, useCallback } from 'react';
import { API_BASE } from '../services/apiBase';

interface UserItem {
  id: string;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
  tokensUsed: number;
  tokensLimit: number;
  tokensRemaining: number;
  planName: string;
  createdAt: string;
  lastLoginAt: string | null;
}

interface VoucherItem {
  code: string;
  label: string;
  tokens: number;
  maxUses: number;
  usedCount: number;
  usedBy: string[];
  isActive: boolean;
  expiresAt: string | null;
  createdAt: string;
}

const ADMIN_SESSION_KEY = 'smartagri_admin_token';

export const AdminPage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [adminToken, setAdminToken] = useState(() => sessionStorage.getItem(ADMIN_SESSION_KEY) || 'open-admin');
  const [tokenInput, setTokenInput] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(true);

  const [users, setUsers] = useState<UserItem[]>([]);
  const [vouchers, setVouchers] = useState<VoucherItem[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [activeTab, setActiveTab] = useState<'stats' | 'vouchers' | 'users'>('stats');

  // فرم تولید کد توکن قابل فروش
  const [vCount, setVCount] = useState(5);
  const [vTokens, setVTokens] = useState(25);
  const [vMaxUses, setVMaxUses] = useState(1);
  const [vLabel, setVLabel] = useState('بسته دانشجویی پایان‌نامه (۲۵ تحلیل)');
  const [vDays, setVDays] = useState(180);
  const [copiedCode, setCopiedCode] = useState('');

  // فرم ساخت کاربر جدید
  const [uName, setUName] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uPass, setUPass] = useState('');
  const [uLimit, setULimit] = useState(30);

  // ویرایش تنظیمات سیستم
  const [supportText, setSupportText] = useState('');
  const [trialCount, setTrialCount] = useState(3);

  const adminHeaders = useCallback(
    (tok = adminToken) => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tok}`,
    }),
    [adminToken]
  );

  const loadAll = useCallback(async (tok: string) => {
    setLoading(true);
    setError('');
    try {
      const headers = { Authorization: `Bearer ${tok}` };
      const [sRes, uRes, vRes] = await Promise.all([
        fetch(`${API_BASE}/admin/stats`, { headers }),
        fetch(`${API_BASE}/admin/users`, { headers }),
        fetch(`${API_BASE}/admin/vouchers`, { headers }),
      ]);
      const [sJson, uJson, vJson] = await Promise.all([sRes.json(), uRes.json(), vRes.json()]);
      if (sRes.status === 401 || sRes.status === 403) {
        setIsUnlocked(false);
        if (tok && tok !== 'open-admin') {
          setError(sJson.error || 'رمز مدیریت (ADMIN_TOKEN) نامعتبر است.');
        }
        return;
      }
      if (!sRes.ok || !sJson.success) {
        setError(sJson.error || 'خطا در دریافت اطلاعات مدیریت.');
        return;
      }
      setIsUnlocked(true);
      sessionStorage.setItem(ADMIN_SESSION_KEY, tok);
      setStats(sJson.data);
      setSupportText(sJson.data.supportContact || '');
      setTrialCount(sJson.data.trialTokens ?? 3);
      if (uJson.success) setUsers(uJson.data);
      if (vJson.success) setVouchers(vJson.data);
    } catch {
      setError('خطا در ارتباط با سرور مدیریت.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (adminToken) loadAll(adminToken);
  }, [adminToken, loadAll]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = tokenInput.trim();
    if (!trimmed) return;
    setAdminToken(trimmed);
  };

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const handleToggleMode = async (newMode: 'token' | 'open') => {
    const res = await fetch(`${API_BASE}/admin/settings`, {
      method: 'PATCH',
      headers: adminHeaders(),
      body: JSON.stringify({ accessMode: newMode }),
    });
    const j = await res.json();
    if (j.success) {
      showToast(newMode === 'token' ? 'حالت فروش با توکن فعال شد.' : 'حالت دسترسی آزاد فعال شد.');
      loadAll(adminToken);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`${API_BASE}/admin/settings`, {
      method: 'PATCH',
      headers: adminHeaders(),
      body: JSON.stringify({ trialTokens: trialCount, supportContact: supportText }),
    });
    const j = await res.json();
    if (j.success) {
      showToast('تنظیمات سیستم ذخیره شد.');
      loadAll(adminToken);
    }
  };

  const handleGenerateVouchers = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`${API_BASE}/admin/vouchers`, {
      method: 'POST',
      headers: adminHeaders(),
      body: JSON.stringify({
        count: vCount,
        tokens: vTokens,
        maxUses: vMaxUses,
        label: vLabel,
        expiresInDays: vDays,
      }),
    });
    const j = await res.json();
    if (j.success) {
      showToast(j.message || 'کدهای توکن جدید تولید شدند.');
      loadAll(adminToken);
    } else {
      setError(j.error || 'خطا در تولید کد');
    }
  };

  const handleDeleteVoucher = async (code: string) => {
    await fetch(`${API_BASE}/admin/vouchers/${encodeURIComponent(code)}`, {
      method: 'DELETE',
      headers: adminHeaders(),
    });
    loadAll(adminToken);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`${API_BASE}/admin/users`, {
      method: 'POST',
      headers: adminHeaders(),
      body: JSON.stringify({ name: uName, email: uEmail, password: uPass, tokensLimit: uLimit }),
    });
    const j = await res.json();
    if (j.success) {
      setUName('');
      setUEmail('');
      setUPass('');
      showToast('حساب دانشجو ایجاد شد.');
      loadAll(adminToken);
    } else {
      setError(j.error || 'خطا در ساخت کاربر');
    }
  };

  const handleTopUpUser = async (u: UserItem, addTokens: number) => {
    const nextLimit = u.tokensLimit === -1 ? -1 : u.tokensLimit + addTokens;
    await fetch(`${API_BASE}/admin/users/${u.id}`, {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify({ tokensLimit: nextLimit }),
    });
    showToast(`+${addTokens} توکن به حساب ${u.name} اضافه شد.`);
    loadAll(adminToken);
  };

  const handleToggleUserActive = async (u: UserItem) => {
    await fetch(`${API_BASE}/admin/users/${u.id}`, {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    loadAll(adminToken);
  };

  const handleDeleteUser = async (u: UserItem) => {
    if (!confirm(`آیا از حذف حساب «${u.name}» مطمئن هستید؟`)) return;
    await fetch(`${API_BASE}/admin/users/${u.id}`, {
      method: 'DELETE',
      headers: adminHeaders(),
    });
    loadAll(adminToken);
  };

  const copyText = (txt: string, tag: string) => {
    navigator.clipboard.writeText(txt);
    setCopiedCode(tag);
    setTimeout(() => setCopiedCode(''), 2000);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            ←
          </button>
          <div>
            <h2 className="text-2xl font-black text-slate-800 dark:text-white">
              مدیریت فروش، کاربران و کدهای توکن
            </h2>
            <p className="text-xs text-slate-500">
              SmartAgri Analyze v2.0.0 — کنترل اشتراک دانشجویان، تولید لایسنس و آمار سامانه
            </p>
          </div>
        </div>

        {isUnlocked && (
          <button
            onClick={() => {
              sessionStorage.removeItem(ADMIN_SESSION_KEY);
              setAdminToken('');
              setIsUnlocked(false);
            }}
            className="px-3 py-1.5 rounded-xl border border-red-300 text-red-600 text-xs font-bold hover:bg-red-50"
          >
            🔒 قفل پنل مدیریت
          </button>
        )}
      </div>

      {error && (
        <div className="p-3.5 bg-red-50 dark:bg-red-950/30 border border-red-300 dark:border-red-800 rounded-2xl text-xs text-red-700 dark:text-red-300 font-bold">
          ❌ {error}
        </div>
      )}

      {notice && (
        <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 rounded-2xl text-xs text-emerald-800 dark:text-emerald-200 font-bold">
          ✅ {notice}
        </div>
      )}

      {!isUnlocked ? (
        <form
          onSubmit={handleUnlock}
          className="max-w-md mx-auto bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 shadow-lg space-y-4"
        >
          <div className="text-center space-y-1">
            <span className="text-4xl">🔐</span>
            <h3 className="text-lg font-black text-slate-800 dark:text-white">احراز هویت مدیر سامانه</h3>
            <p className="text-xs text-slate-500">
              رمز مدیریت (`ADMIN_TOKEN`) را وارد کنید تا به پنل تولید کد توکن و مدیریت کاربران دسترسی یابید.
            </p>
          </div>
          <input
            type="password"
            dir="ltr"
            required
            className="input text-center font-mono"
            value={tokenInput}
            onChange={e => setTokenInput(e.target.value)}
            placeholder="ADMIN_TOKEN"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-slate-800 to-indigo-900 text-white rounded-xl font-black text-sm shadow-md"
          >
            {loading ? '⏳ در حال بررسی...' : 'ورود به پنل مدیریت ←'}
          </button>
        </form>
      ) : (
        <>
          {/* Tabs */}
          <div className="flex gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl w-fit flex-wrap">
            {[
              { id: 'stats', label: '📊 آمار و تنظیمات فروش' },
              { id: 'vouchers', label: `🎟️ کدهای توکن قابل فروش (${vouchers.length})` },
              { id: 'users', label: `👥 کاربران و دانشجویان (${users.length})` },
            ].map(t => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as any)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                  activeTab === t.id
                    ? 'bg-white dark:bg-slate-900 shadow-sm text-blue-600 dark:text-blue-400'
                    : 'text-slate-500'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === 'stats' && stats && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'کل کاربران ثبت‌شده', val: stats.totalUsers },
                  { label: 'کاربران فعال', val: stats.activeUsers },
                  { label: 'کل توکن‌های صادرشده', val: stats.totalTokensIssued },
                  { label: 'توکن‌های مصرف‌شده', val: stats.totalTokensUsed },
                  { label: 'کدهای توکن فعال', val: stats.activeVouchers },
                  { label: 'تحلیل‌های انجام‌شده', val: stats.totalAnalyses },
                  { label: 'حالت دسترسی فعلی', val: stats.accessMode === 'token' ? 'فروش با توکن 🎟️' : 'آزاد 🔓' },
                  { label: 'نسخه سامانه', val: `v${stats.systemVersion}` },
                ].map(({ label, val }) => (
                  <div
                    key={label}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 text-center"
                  >
                    <p className="text-xs text-slate-400 mb-1">{label}</p>
                    <p className="text-xl font-black text-slate-800 dark:text-white">{val}</p>
                  </div>
                ))}
              </div>

              {/* کنترل حالت فروش */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div>
                    <h3 className="font-black text-slate-800 dark:text-white text-sm">
                      ⚙️ نحوه دسترسی کاربران به تحلیل داده‌های شخصی و خروجی اکسل
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      در حالت «فروش با توکن»، اجرای داده‌های نمونه رایگان است اما تحلیل داده شخصی و خروجی اکسل نیازمند توکن است.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleMode('token')}
                      className={`px-4 py-2 rounded-xl text-xs font-black border ${
                        stats.accessMode === 'token'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'border-slate-300 text-slate-600'
                      }`}
                    >
                      🎟️ حالت تجاری با توکن
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleMode('open')}
                      className={`px-4 py-2 rounded-xl text-xs font-black border ${
                        stats.accessMode === 'open'
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'border-slate-300 text-slate-600'
                      }`}
                    >
                      🔓 حالت دسترسی آزاد
                    </button>
                  </div>
                </div>

                <form onSubmit={handleSaveSettings} className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <label className="label">تعداد توکن هدیه هنگام ثبت‌نام</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      className="input"
                      value={trialCount}
                      onChange={e => setTrialCount(+e.target.value)}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="label">متن راهنمای خرید بسته و شماره/آیدی پشتیبانی (نمایش در پنجره کاربران)</label>
                    <div className="flex gap-2">
                      <input
                        className="input flex-1"
                        value={supportText}
                        onChange={e => setSupportText(e.target.value)}
                      />
                      <button
                        type="submit"
                        className="px-5 py-2 bg-indigo-600 text-white rounded-xl text-xs font-black whitespace-nowrap"
                      >
                        ذخیره تنظیمات
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          )}

          {activeTab === 'vouchers' && (
            <div className="space-y-6">
              {/* فرم تولید کد توکن */}
              <form
                onSubmit={handleGenerateVouchers}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 space-y-4"
              >
                <h3 className="font-black text-slate-800 dark:text-white text-sm">
                  ✨ تولید انبوه کد توکن / لایسنس قابل فروش به دانشجویان
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  <div>
                    <label className="label">تعداد کد برای تولید</label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      className="input"
                      value={vCount}
                      onChange={e => setVCount(+e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label">تعداد توکن هر کد (-1 نامحدود)</label>
                    <input
                      type="number"
                      min={-1}
                      max={10000}
                      className="input"
                      value={vTokens}
                      onChange={e => setVTokens(+e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label">ظرفیت استفاده هر کد</label>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      className="input"
                      value={vMaxUses}
                      onChange={e => setVMaxUses(+e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label">اعتبار (روز)</label>
                    <input
                      type="number"
                      min={1}
                      max={3650}
                      className="input"
                      value={vDays}
                      onChange={e => setVDays(+e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label">عنوان بسته</label>
                    <input
                      className="input"
                      value={vLabel}
                      onChange={e => setVLabel(e.target.value)}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl text-xs font-black shadow-md"
                  >
                    🎟️ تولید کدهای توکن جدید
                  </button>
                  {vouchers.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          vouchers
                            .filter(v => v.usedCount < v.maxUses)
                            .map(v => `${v.code} (${v.tokens === -1 ? 'نامحدود' : v.tokens + ' توکن'})`)
                            .join('\n'),
                          'ALL'
                        )
                      }
                      className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-xl text-xs font-bold"
                    >
                      {copiedCode === 'ALL' ? '✅ همه کدهای فعال کپی شدند' : '📋 کپی لیست کدهای استفاده‌نشده'}
                    </button>
                  )}
                </div>
              </form>

              {/* جدول کدها */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-700 text-white text-xs">
                        {['کد توکن', 'عنوان بسته', 'تعداد توکن', 'مصرف / ظرفیت', 'استفاده‌کنندگان', 'عملیات'].map(h => (
                          <th key={h} className="px-4 py-2.5 text-right font-bold">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {vouchers.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center text-slate-400 text-xs">
                            هنوز کد توکنی تولید نشده است. از فرم بالا اولین سری کدهای فروش را بسازید.
                          </td>
                        </tr>
                      ) : (
                        vouchers.map((v, i) => (
                          <tr
                            key={v.code}
                            className={`border-b border-slate-100 dark:border-slate-800 ${i % 2 === 0 ? '' : 'bg-slate-50 dark:bg-slate-800/50'}`}
                          >
                            <td className="px-4 py-2 font-mono font-black text-emerald-700 dark:text-emerald-300" dir="ltr">
                              {v.code}
                            </td>
                            <td className="px-4 py-2 text-xs font-bold">{v.label}</td>
                            <td className="px-4 py-2 text-center font-mono font-bold">
                              {v.tokens === -1 ? '∞ نامحدود' : v.tokens}
                            </td>
                            <td className="px-4 py-2 text-center font-mono text-xs">
                              {v.usedCount} / {v.maxUses}
                            </td>
                            <td className="px-4 py-2 text-xs text-slate-500 font-mono">
                              {v.usedBy.length ? v.usedBy.join(', ') : '—'}
                            </td>
                            <td className="px-4 py-2 flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => copyText(v.code, v.code)}
                                className="px-2.5 py-1 bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-200 rounded-lg text-xs font-bold"
                              >
                                {copiedCode === v.code ? '✓ کپی شد' : '📋 کپی'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteVoucher(v.code)}
                                className="px-2.5 py-1 bg-red-50 dark:bg-red-900/30 text-red-600 rounded-lg text-xs font-bold"
                              >
                                حذف
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="space-y-6">
              {/* ایجاد کاربر توسط مدیر */}
              <form
                onSubmit={handleCreateUser}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 space-y-3"
              >
                <h3 className="font-black text-slate-800 dark:text-white text-sm">
                  ➕ ایجاد حساب مستقیم برای دانشجو / استاد
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                  <input
                    required
                    className="input"
                    placeholder="نام و نام خانوادگی"
                    value={uName}
                    onChange={e => setUName(e.target.value)}
                  />
                  <input
                    required
                    dir="ltr"
                    className="input"
                    placeholder="ایمیل یا شماره موبایل"
                    value={uEmail}
                    onChange={e => setUEmail(e.target.value)}
                  />
                  <input
                    required
                    dir="ltr"
                    className="input"
                    placeholder="رمز عبور"
                    value={uPass}
                    onChange={e => setUPass(e.target.value)}
                  />
                  <input
                    type="number"
                    min={-1}
                    className="input"
                    placeholder="تعداد توکن (-1 نامحدود)"
                    value={uLimit}
                    onChange={e => setULimit(+e.target.value)}
                  />
                  <button
                    type="submit"
                    className="py-2.5 px-4 bg-blue-600 text-white rounded-xl text-xs font-black"
                  >
                    ساخت حساب
                  </button>
                </div>
              </form>

              {/* لیست کاربران */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-700 text-white text-xs">
                        {['نام', 'شناسه / ایمیل', 'بسته', 'وضعیت', 'مصرف / سقف توکن', 'عملیات سریع'].map(h => (
                          <th key={h} className="px-4 py-2.5 text-right font-bold">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {users.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center text-slate-400 text-xs">
                            هنوز کاربری ثبت‌نام نکرده است.
                          </td>
                        </tr>
                      ) : (
                        users.map((u, i) => (
                          <tr
                            key={u.id}
                            className={`border-b border-slate-100 dark:border-slate-800 ${i % 2 === 0 ? '' : 'bg-slate-50 dark:bg-slate-800/50'}`}
                          >
                            <td className="px-4 py-2 font-bold text-slate-800 dark:text-white">{u.name}</td>
                            <td className="px-4 py-2 text-slate-500 font-mono text-xs">{u.email}</td>
                            <td className="px-4 py-2 text-xs">{u.planName}</td>
                            <td className="px-4 py-2">
                              <span
                                className={`px-2 py-0.5 text-xs font-bold rounded-full ${
                                  u.isActive
                                    ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300'
                                    : 'bg-red-100 text-red-700'
                                }`}
                              >
                                {u.isActive ? 'فعال' : 'مسدود'}
                              </span>
                            </td>
                            <td className="px-4 py-2 text-center font-mono text-xs font-bold">
                              {u.tokensUsed} / {u.tokensLimit === -1 ? '∞' : u.tokensLimit}
                            </td>
                            <td className="px-4 py-2 flex items-center gap-1.5 flex-wrap">
                              {u.tokensLimit !== -1 && (
                                <button
                                  type="button"
                                  onClick={() => handleTopUpUser(u, 10)}
                                  className="px-2 py-1 bg-emerald-100 text-emerald-800 rounded text-xs font-bold"
                                >
                                  +۱۰ توکن
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleToggleUserActive(u)}
                                className="px-2 py-1 bg-amber-100 text-amber-800 rounded text-xs font-bold"
                              >
                                {u.isActive ? 'تعلیق' : 'فعال‌سازی'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(u)}
                                className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs font-bold"
                              >
                                حذف
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
