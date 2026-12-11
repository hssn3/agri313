import React, { useCallback, useEffect, useState } from 'react';
import { API_BASE } from '../services/apiBase';

interface AdminStats {
  totalAnalyses: number;
  accessMode: string;
  supportContact: string;
  systemVersion: string;
  storage: string;
}

/** پنل مدیریتی موقتِ باز برای تست؛ احراز هویت مدیریتی بعداً جداگانه تعریف می‌شود. */
export const AdminPage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [supportContact, setSupportContact] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_BASE}/admin/stats`);
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.error || 'خطا در دریافت آمار سامانه.');
      setStats(json.data);
      setSupportContact(json.data.supportContact || '');
    } catch (err: any) {
      setError(err?.message || 'خطا در ارتباط با سرور مدیریت.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadStats(); }, [loadStats]);

  const saveSettings = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    try {
      const response = await fetch(`${API_BASE}/admin/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessMode: 'open', tokenCostAnalysis: 0, tokenCostExcel: 0, supportContact }),
      });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.error || 'ذخیره تنظیمات انجام نشد.');
      setNotice('تنظیمات ذخیره شد؛ دسترسی کاربران همچنان آزاد است.');
      window.setTimeout(() => setNotice(''), 3500);
      await loadStats();
    } catch (err: any) {
      setError(err?.message || 'ذخیره تنظیمات انجام نشد.');
    }
  };

  return (
    <section className="space-y-6 animate-fade-in">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700">بازگشت</button>
          <div>
            <h1 className="text-2xl font-black text-slate-800 dark:text-white">مدیریت و آمار سامانه</h1>
            <p className="text-xs text-slate-500">پنل تست باز است؛ دسترسی کاربران بدون رمز و توکن انجام می‌شود.</p>
          </div>
        </div>
        <button onClick={() => void loadStats()} disabled={loading} className="px-3 py-2 rounded-xl border text-sm">{loading ? 'در حال دریافت…' : 'به‌روزرسانی'}</button>
      </header>

      {error && <p role="alert" className="p-3 rounded-xl bg-red-50 text-red-700">{error}</p>}
      {notice && <p role="status" className="p-3 rounded-xl bg-emerald-50 text-emerald-700">{notice}</p>}

      {stats && <>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            ['تحلیل‌های انجام‌شده', stats.totalAnalyses],
            ['دسترسی کاربران', 'آزاد'],
            ['نسخه سامانه', `v${stats.systemVersion}`],
          ].map(([label, value]) => <div key={String(label)} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 text-center">
            <p className="text-xs text-slate-500">{label}</p><p className="text-xl font-black mt-1">{value}</p>
          </div>)}
        </div>
        <form onSubmit={saveSettings} className="max-w-2xl space-y-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-5">
          <h2 className="font-black">تنظیمات عمومی</h2>
          <label className="block text-sm font-bold" htmlFor="support-contact">متن راهنمای پشتیبانی</label>
          <input id="support-contact" className="input w-full" value={supportContact} onChange={e => setSupportContact(e.target.value)} />
          <p className="text-xs text-slate-500">حالت دسترسی روی آزاد ثابت است و این پنل امکان فعال‌کردن رمز، ورود یا فروش توکن را ندارد.</p>
          <button type="submit" disabled={loading} className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold">ذخیره تنظیمات</button>
        </form>
      </>}
    </section>
  );
};