import React from 'react';
import { TraitStats } from '../types';
import { BookRefLink } from '../contexts/BookRefContext';

interface Props {
  stats: Record<string, TraitStats>;
  onTransform: (trait: string, type: 'log' | 'sqrt' | 'arcsin' | 'reciprocal') => void;
}

export const DescriptiveStats: React.FC<Props> = ({ stats, onTransform }) => (
  <div className="space-y-4">
    <div className="flex items-center justify-between flex-wrap gap-2">
      <h3 className="text-xl font-black text-slate-800 dark:text-white">📋 آمار توصیفی و سلامت داده‌ها</h3>
      <BookRefLink label="بخش اول (مبانی آمار) و بخش ششم (تبدیل داده‌ها)" page={165} />
    </div>
    {Object.values(stats).map(s => {
      const se = s.n > 0 ? s.stdDev / Math.sqrt(s.n) : 0;
      return (
        <div key={s.traitName} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
          <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
            <div className="flex items-center gap-3">
              <span className="font-black text-slate-800 dark:text-white text-base">صفت: {s.traitName}</span>
              <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${s.cv < 20 ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' : 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300'}`}>
                CV = {s.cv.toFixed(2)}%
              </span>
            </div>
            <div className="flex items-center gap-2">
              {s.isNormal
                ? <span className="flex items-center gap-1 text-xs font-bold text-green-600 dark:text-green-400">✅ توزیع نرمال (p={s.swPValue.toFixed(3)})</span>
                : <span className="flex items-center gap-1 text-xs font-bold text-orange-600 dark:text-orange-400">⚠️ غیرنرمال (p={s.swPValue.toFixed(3)})</span>
              }
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2.5 mb-4">
            {[
              { label: 'n', val: s.n, mono: false },
              { label: 'میانگین', val: s.mean.toFixed(4), mono: true },
              { label: 'خطای معیار (SE)', val: se.toFixed(4), mono: true },
              { label: 'انحراف معیار', val: s.stdDev.toFixed(4), mono: true },
              { label: 'واریانس', val: s.variance.toFixed(4), mono: true },
              { label: 'حداقل', val: s.min.toFixed(4), mono: true },
              { label: 'حداکثر', val: s.max.toFixed(4), mono: true },
              { label: 'چولگی', val: s.skewness.toFixed(3), mono: true },
              { label: 'کشیدگی', val: s.kurtosis.toFixed(3), mono: true },
              { label: 'W (Shapiro)', val: s.swW.toFixed(4), mono: true },
            ].map(({ label, val, mono }) => (
              <div key={label} className="bg-slate-50 dark:bg-slate-800 rounded-xl p-2 text-center">
                <p className="text-[10px] text-slate-400 mb-1">{label}</p>
                <p className={`font-black text-slate-800 dark:text-white text-xs sm:text-sm ${mono ? 'font-mono' : ''}`}>{val}</p>
              </div>
            ))}
          </div>

          <div className={`flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 ${!s.isNormal ? 'bg-amber-50/50 dark:bg-amber-950/20 -mx-5 -mb-5 px-5 py-3 rounded-b-2xl' : ''}`}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-300 font-bold">
                {s.isNormal ? 'تبدیل داده‌ها (اختیاری):' : '⚠️ توصیه تبدیل داده برای نرمال‌سازی:'}
              </span>
              {([
                { type: 'sqrt' as const, label: 'جذری √(Y+0.5)' },
                { type: 'log' as const, label: 'لگاریتمی Log₁₀(Y+1)' },
                { type: 'arcsin' as const, label: 'زاویه‌ای Arcsin√p' },
                { type: 'reciprocal' as const, label: 'معکوس 1/Y' },
              ]).map(btn => (
                <button
                  key={btn.type}
                  onClick={() => onTransform(s.traitName, btn.type)}
                  className="px-3 py-1.5 text-xs font-bold bg-slate-100 dark:bg-slate-700 hover:bg-blue-100 dark:hover:bg-blue-900/40 hover:text-blue-700 dark:hover:text-blue-300 rounded-lg transition-colors"
                >
                  {btn.label}
                </button>
              ))}
            </div>
            <BookRefLink label="تبدیل داده‌ها" page={165} />
          </div>
        </div>
      );
    })}
  </div>
);
