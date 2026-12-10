import React, { useState } from 'react';
import type { TraitStats, BartlettResult } from '../types';
import { BookRefLink } from '../contexts/BookRefContext';
import { MathFormula, BilingualGlossaryBox } from './MathFormula';

interface Props {
  stats: Record<string, TraitStats>;
  bartlett?: Record<string, BartlettResult>;
  onTransform: (trait: string, type: 'log' | 'sqrt' | 'arcsin' | 'reciprocal') => void;
}

export const DescriptiveStats: React.FC<Props> = ({ stats, bartlett, onTransform }) => {
  const [openBartlett, setOpenBartlett] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-xl font-black text-slate-800 dark:text-white">📋 آمار توصیفی، آزمون نرمالیته و همگنی واریانس (بارتلت)</h3>
        <BookRefLink label="بخش اول (مبانی آمار) و بخش ششم (تبدیل داده‌ها)" page={165} />
      </div>
      {Object.values(stats).map(s => {
        const se = s.n > 0 ? s.stdDev / Math.sqrt(s.n) : 0;
        const bt = bartlett?.[s.traitName];
        const needsTransform = !s.isNormal || (bt && !bt.isHomogeneous);
        const showGroups = !!openBartlett[s.traitName];

        return (
          <div key={s.traitName} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="font-black text-slate-800 dark:text-white text-base">صفت: {s.traitName}</span>
                <span
                  title="ضریب تغییرات — Coefficient of Variation"
                  className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${s.cv < 20 ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' : 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300'}`}
                >
                  ضریب تغییرات (CV) = <span className="font-mono">{s.cv.toFixed(2)}%</span>
                </span>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                {s.isNormal
                  ? <span title="آزمون نرمالیته شاپیرو-ویلک (Shapiro-Wilk)" className="flex items-center gap-1 text-xs font-bold text-green-600 dark:text-green-400">✅ نرمال (شاپیرو-ویلک p={s.swPValue.toFixed(3)})</span>
                  : <span title="آزمون نرمالیته شاپیرو-ویلک (Shapiro-Wilk)" className="flex items-center gap-1 text-xs font-bold text-orange-600 dark:text-orange-400">⚠️ غیرنرمال (شاپیرو-ویلک p={s.swPValue.toFixed(3)})</span>
                }
                {bt && (
                  bt.isHomogeneous
                    ? <span className="flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">✅ واریانس همگن (بارتلت p={bt.pValue.toFixed(3)})</span>
                    : <span className="flex items-center gap-1 text-xs font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-0.5 rounded-full border border-rose-200 dark:border-rose-800">⚠️ ناهمگنی واریانس (بارتلت p={bt.pValue.toFixed(3)})</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2.5">
              {[
                { label: 'تعداد (n)', val: s.n, mono: false, title: 'Sample Size — تعداد کل مشاهدات' },
                { label: 'میانگین (Mean)', val: s.mean.toFixed(4), mono: true, title: 'Arithmetic Mean — میانگین حسابی' },
                { label: 'خطای معیار (SE)', val: se.toFixed(4), mono: true, title: 'Standard Error — خطای معیار میانگین' },
                { label: 'انحراف معیار (SD)', val: s.stdDev.toFixed(4), mono: true, title: 'Standard Deviation — انحراف معیار' },
                { label: 'واریانس (S²)', val: s.variance.toFixed(4), mono: true, title: 'Sample Variance — واریانس نمونه' },
                { label: 'حداقل (Min)', val: s.min.toFixed(4), mono: true, title: 'Minimum — کمترین مقدار' },
                { label: 'حداکثر (Max)', val: s.max.toFixed(4), mono: true, title: 'Maximum — بیشترین مقدار' },
                { label: 'چولگی (Skew)', val: s.skewness.toFixed(3), mono: true, title: 'Skewness — میزان عدم تقارن توزیع' },
                { label: 'کشیدگی (Kurt)', val: s.kurtosis.toFixed(3), mono: true, title: 'Kurtosis — میزان تیزی یا پهن‌شدگی توزیع' },
                { label: 'آماره W (Shapiro)', val: s.swW.toFixed(4), mono: true, title: 'Shapiro-Wilk Statistic — آماره آزمون نرمالیته' },
              ].map(({ label, val, mono, title }) => (
                <div key={label} title={title} className="bg-slate-50 dark:bg-slate-800 rounded-xl p-2 text-center">
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-1">{label}</p>
                  <p className={`font-black text-slate-800 dark:text-white text-xs sm:text-sm ${mono ? 'font-mono' : ''}`}>{val}</p>
                </div>
              ))}
            </div>

            {/* کارت آزمون همگنی واریانس بارتلت (Bartlett's Test) */}
            {bt && (
              <div className={`rounded-xl border p-3.5 text-xs space-y-2.5 ${
                bt.isHomogeneous
                  ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50'
                  : 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/60'
              }`}>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-slate-800 dark:text-white">
                      ⚖️ آزمون یکنواختی واریانس بارتلت (Bartlett&apos;s χ² Test)
                    </span>
                    <BookRefLink label="پیش‌فرض همگنی واریانس و جدول ۲ کای‌دو" page={365} />
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenBartlett(prev => ({ ...prev, [s.traitName]: !prev[s.traitName] }))}
                    className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    {showGroups ? 'بستن واریانس تیمارها ▲' : `مشاهده واریانس ${bt.groups.length} تیمار ▼`}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" title="آماره کای‌دو محاسبه‌شده — Calculated Chi-Square">
                    <MathFormula tex="\chi^2" /> محاسبه: <strong className="font-mono">{bt.chiSquare.toFixed(4)}</strong>
                  </span>
                  <span className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" title="درجه آزادی — Degrees of Freedom">
                    درجه آزادی (df): <strong className="font-mono">{bt.df}</strong>
                  </span>
                  <span className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                    <MathFormula tex="\chi^2_{0.05}" /> (جدول ۵٪): <strong className="font-mono">{bt.chiTab05.toFixed(3)}</strong>
                  </span>
                  <span className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                    <MathFormula tex="\chi^2_{0.01}" /> (جدول ۱٪): <strong className="font-mono">{bt.chiTab01.toFixed(3)}</strong>
                  </span>
                  <span className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" title="واریانس ادغام‌شده — Pooled Variance">
                    واریانس ادغام‌شده (<MathFormula tex="S_p^2" />): <strong className="font-mono">{bt.pooledVariance.toFixed(4)}</strong>
                  </span>
                  <span className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                    احتمال (p-value): <strong className="font-mono">{bt.pValue < 0.0001 ? '<0.0001' : bt.pValue.toFixed(4)}</strong> ({bt.significance})
                  </span>
                </div>

                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{bt.note}</p>

                {showGroups && (
                  <div className="overflow-x-auto pt-1">
                    <table className="w-full text-[11px] bg-white dark:bg-slate-900 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
                      <thead>
                        <tr className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          <th className="px-3 py-1.5 text-right font-bold">تیمار / گروه</th>
                          <th className="px-3 py-1.5 text-center font-bold">تعداد (n)</th>
                          <th className="px-3 py-1.5 text-center font-bold">df</th>
                          <th className="px-3 py-1.5 text-center font-bold">میانگین</th>
                          <th className="px-3 py-1.5 text-center font-bold">واریانس (Sᵢ²)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bt.groups.map(g => (
                          <tr key={g.name} className="border-t border-slate-100 dark:border-slate-800">
                            <td className="px-3 py-1 font-bold text-slate-800 dark:text-white">{g.name}</td>
                            <td className="px-3 py-1 text-center font-mono">{g.n}</td>
                            <td className="px-3 py-1 text-center font-mono">{g.df}</td>
                            <td className="px-3 py-1 text-center font-mono">{g.mean.toFixed(4)}</td>
                            <td className="px-3 py-1 text-center font-mono font-bold text-indigo-700 dark:text-indigo-300">{g.variance.toFixed(4)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            <div className={`flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 ${needsTransform ? 'bg-amber-50/50 dark:bg-amber-950/20 -mx-5 -mb-5 px-5 py-3 rounded-b-2xl' : ''}`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-300 font-bold">
                  {needsTransform ? '⚠️ توصیه تبدیل داده برای رفع عدم نرمالی / ناهمگنی واریانس:' : 'تبدیل داده‌ها (اختیاری):'}
                </span>
                {([
                  { type: 'sqrt' as const, label: 'جذری', tex: '\\sqrt{Y + 0.5}' },
                  { type: 'log' as const, label: 'لگاریتمی', tex: '\\log_{10}(Y + 1)' },
                  { type: 'arcsin' as const, label: 'زاویه‌ای', tex: '\\arcsin\\sqrt{p}' },
                  { type: 'reciprocal' as const, label: 'معکوس', tex: '\\frac{1}{Y}' },
                ]).map(btn => (
                  <button
                    key={btn.type}
                    onClick={() => onTransform(s.traitName, btn.type)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-slate-100 dark:bg-slate-700 hover:bg-blue-100 dark:hover:bg-blue-900/40 hover:text-blue-700 dark:hover:text-blue-300 rounded-lg transition-colors"
                  >
                    <span>{btn.label}</span>
                    <MathFormula tex={btn.tex} />
                  </button>
                ))}
              </div>
              <BookRefLink label="تبدیل داده‌ها" page={165} />
            </div>
          </div>
        );
      })}
      <BilingualGlossaryBox
        title="📖 راهنمای نمادهای آمار توصیفی، نرمالیته و آزمون بارتلت (فارسی و انگلیسی)"
        symbolKeys={['n_obs', 'y_bar', 'SE', 'SD', 'CV', 'SW', 'chi2', 'S_p2', 'S_i2', 'df', 'p_val']}
      />
    </div>
  );
};
