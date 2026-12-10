import React from 'react';
import type { PostHocResult } from '../types/index.js';
import { useBookRef, BookRefLink } from '../contexts/BookRefContext';
import { MathFormula, FormulaSymbolChips, MATH_SYMBOLS } from './MathFormula';

interface Props { results: Record<string, PostHocResult> }

const METHOD_NAME: Record<string, string> = {
  DUNCAN: 'آزمون دانکن (Duncan Multiple Range)',
  TUKEY: 'آزمون توکی (Tukey HSD)',
  LSD: 'آزمون حداقل اختلاف معنی‌دار (LSD)',
  DUNNETT: 'آزمون دانت (Dunnett — مقایسه با شاهد)',
  SNK: 'آزمون استیودنت-نیومن-کولز (SNK)',
};

const METHOD_FORMULA: Record<string, { tex: string; label: string }> = {
  DUNCAN: { tex: 'LSR_p = q_{\\alpha_p,\\,p,\\,df_E} \\cdot \\sqrt{\\frac{MS_E}{r}}', label: 'فرمول دامنه بحرانی دانکن (Least Significant Range — LSR)' },
  TUKEY: { tex: 'HSD = q_{\\alpha,\\,t,\\,df_E} \\cdot \\sqrt{\\frac{MS_E}{r}}', label: 'فرمول تفاوت بحرانی توکی (Honestly Significant Difference — HSD)' },
  LSD: { tex: 'LSD = t_{\\alpha/2,\\,df_E} \\cdot \\sqrt{\\frac{2 \\cdot MS_E}{r}}', label: 'فرمول حداقل اختلاف معنی‌دار (Least Significant Difference — LSD)' },
  SNK: { tex: 'W_p = q_{\\alpha,\\,p,\\,df_E} \\cdot \\sqrt{\\frac{MS_E}{r}}', label: 'فرمول دامنه بحرانی (Student-Newman-Keuls — SNK)' },
  DUNNETT: { tex: 'D = d_{\\alpha,\\,t-1,\\,df_E} \\cdot \\sqrt{\\frac{2 \\cdot MS_E}{r}}', label: 'فرمول مقدار بحرانی دانت (Dunnett Critical Value)' },
};

const METHOD_BOOK_PAGE: Record<string, { label: string; page: number }> = {
  LSD: { label: 'بخش ۳-۷-۱: آزمون LSD', page: 35 },
  DUNCAN: { label: 'بخش ۳-۷-۲: آزمون دانکن', page: 37 },
  TUKEY: { label: 'بخش ۳-۷-۳: آزمون توکی', page: 39 },
  SNK: { label: 'بخش ۳-۷-۴: آزمون SNK', page: 41 },
  DUNNETT: { label: 'بخش ۳-۷-۵: آزمون دانت', page: 42 },
};

export const MeanComparisonTable: React.FC<Props> = ({ results }) => {
  const { showBookRef } = useBookRef();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-xl font-black text-slate-800 dark:text-white flex items-center gap-2">
          {showBookRef
            ? '🏆 مقایسه میانگین تیمارها — بر اساس کتاب دکتر سیدعلی پیغمبری'
            : '🏆 مقایسه میانگین تیمارها (Post-Hoc)'}
        </h3>
        <BookRefLink label="بخش ۳-۷: مقایسه میانگین‌ها" page={35} />
      </div>

      {Object.values(results).map(ph => {
        const isDunnett = ph.method === 'DUNNETT';
        const methodRef = METHOD_BOOK_PAGE[ph.method];

        return (
          <div key={ph.traitName} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
            <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-black text-slate-800 dark:text-white">صفت: {ph.traitName}</span>
                {methodRef && <BookRefLink label={methodRef.label} page={methodRef.page} />}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-600 dark:text-slate-300 font-bold bg-white dark:bg-slate-900 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                  روش: {METHOD_NAME[ph.method] || ph.method}
                </span>
                {ph.isSignificant
                  ? <span className="px-2.5 py-0.5 text-xs font-black bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300 rounded-full">معنی‌دار ✓</span>
                  : <span className="px-2.5 py-0.5 text-xs font-black bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400 rounded-full">غیرمعنی‌دار</span>
                }
              </div>
            </div>

            {!ph.isSignificant ? (
              <div className="p-6 text-center text-slate-500 text-sm">
                بر اساس آزمون F در جدول ANOVA، اثر تیمار معنی‌دار نشده است؛ بنابراین از نظر علمی نیازی به مقایسه میانگین‌ها نیست.
              </div>
            ) : (
              <div className="p-4 overflow-x-auto space-y-4">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-slate-500 border-b border-slate-100 dark:border-slate-800">
                      <th className="py-2.5 px-3 text-right font-bold">رتبه</th>
                      <th className="py-2.5 px-3 text-right font-bold">تیمار</th>
                      <th className="py-2.5 px-3 text-center font-bold">میانگین</th>
                      {isDunnett ? (
                        <>
                          <th className="py-2.5 px-3 text-center font-bold">اختلاف با شاهد</th>
                          <th className="py-2.5 px-3 text-center font-bold">وضعیت معنی‌داری</th>
                        </>
                      ) : (
                        <th className="py-2.5 px-3 text-center font-bold">حروف گروه‌بندی</th>
                      )}
                      <th className="py-2.5 px-3 text-right font-bold">نمودار ستونی مقایسه</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const maxMean = Math.max(...ph.groups.map(g => Math.abs(g.mean))) || 1;
                      return ph.groups.map((g, i) => {
                        const pct = Math.max(2, Math.min(100, (Math.abs(g.mean) / maxMean) * 100));
                        const isTop = i === 0;
                        const isControl = isDunnett && g.name === ph.controlName;

                        return (
                          <tr key={g.name} className={`border-b border-slate-50 dark:border-slate-800/50 ${isControl ? 'bg-amber-50/50 dark:bg-amber-950/20 font-bold' : isTop ? 'bg-green-50/50 dark:bg-green-900/10' : ''}`}>
                            <td className="py-2.5 px-3 text-slate-400 text-xs font-mono">{i + 1}</td>
                            <td className="py-2.5 px-3 font-bold text-slate-800 dark:text-white flex items-center gap-2">
                              <span>{g.name}</span>
                              {isControl && <span className="text-[10px] bg-amber-200 dark:bg-amber-900 text-amber-800 dark:text-amber-200 px-1.5 py-0.5 rounded font-bold">کنترل / شاهد</span>}
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-700 dark:text-slate-200">
                              {g.mean.toFixed(4)}
                              {isTop && !isControl && <span className="mr-1 text-xs text-green-600 dark:text-green-400">★</span>}
                            </td>

                            {isDunnett ? (
                              <>
                                <td className="py-2.5 px-3 text-center font-mono text-xs">
                                  {isControl ? '—' : `${g.diffWithControl && g.diffWithControl > 0 ? '+' : ''}${g.diffWithControl?.toFixed(4)}`}
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  {isControl ? (
                                    <span className="text-xs text-slate-400 font-bold">مبنای مقایسه</span>
                                  ) : g.isDifferentFromControl ? (
                                    <span className="px-2 py-0.5 bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300 rounded font-bold text-xs">
                                      تفاوت معنی‌دار (*)
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded font-bold text-xs">
                                      مشابه شاهد (ns)
                                    </span>
                                  )}
                                </td>
                              </>
                            ) : (
                              <td className="py-2.5 px-3 text-center">
                                <span className="inline-block min-w-[2rem] px-2.5 py-1 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-800 dark:text-indigo-200 rounded-lg font-black text-sm uppercase">
                                  {g.letter}
                                </span>
                              </td>
                            )}

                            <td className="py-2.5 px-3 w-48">
                              <div className="bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
                                <div className="h-2.5 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all"
                                  style={{ width: `${Math.max(4, pct)}%` }} />
                              </div>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>

                {/* مقادیر بحرانی LSR یا SNK */}
                {ph.lsrTable && (
                  <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-xl border border-blue-200 dark:border-blue-900/50 text-xs text-blue-900 dark:text-blue-200">
                    <div className="font-bold mb-1.5">
                      {ph.method === 'SNK'
                        ? '📊 مقادیر بحرانی دامنه‌ای آزمون SNK (Student-Newman-Keuls):'
                        : '📊 مقادیر بحرانی دانکن (Least Significant Ranges - LSR):'}
                    </div>
                    <div className="flex flex-wrap gap-3 font-mono">
                      {Object.entries(ph.lsrTable).map(([span, val]) => (
                        <span key={span} className="bg-white dark:bg-slate-900 px-2.5 py-1 rounded-md border border-blue-200 dark:border-blue-800">
                          دامنه p={span} ({ph.method === 'SNK' ? 'SNK' : 'LSR'}): <strong className="text-blue-600 dark:text-blue-400">{val}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* فرمول ریاضی استاندارد آزمون مقایسه میانگین + راهنمای دوزبانه نمادها */}
                {METHOD_FORMULA[ph.method] && (
                  <div className="p-3.5 bg-indigo-50/50 dark:bg-indigo-950/20 rounded-xl border border-indigo-200/70 dark:border-indigo-900/50 space-y-2">
                    <div className="text-xs font-bold text-indigo-800 dark:text-indigo-300">
                      📐 {METHOD_FORMULA[ph.method].label}:
                    </div>
                    <div className="bg-white dark:bg-slate-900 rounded-xl border border-indigo-100 dark:border-indigo-900/50 py-2 px-3 text-indigo-900 dark:text-indigo-200">
                      <MathFormula tex={METHOD_FORMULA[ph.method].tex} block className="text-sm sm:text-base" />
                    </div>
                    <FormulaSymbolChips
                      symbols={[
                        ...(ph.method === 'DUNCAN' ? [MATH_SYMBOLS.LSR] : []),
                        ...(ph.method === 'TUKEY' ? [MATH_SYMBOLS.HSD] : []),
                        ...(ph.method === 'LSD' ? [MATH_SYMBOLS.LSD] : []),
                        ...(ph.method === 'SNK' ? [MATH_SYMBOLS.SNK] : []),
                        ...(ph.method === 'DUNNETT' ? [MATH_SYMBOLS.Dunnett_D] : []),
                        MATH_SYMBOLS.MS_E,
                        MATH_SYMBOLS.df_E,
                        MATH_SYMBOLS.r,
                      ]}
                    />
                  </div>
                )}

                {ph.criticalValue != null && (
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between flex-wrap gap-2">
                    <span>
                      مقدار بحرانی {isDunnett ? 'آزمون دانت (d)' : ph.method === 'TUKEY' ? 'آزمون توکی (HSD)' : 'آزمون LSD'}:{' '}
                      <strong className="font-mono text-indigo-600 dark:text-indigo-400">{ph.criticalValue.toFixed(4)}</strong>
                    </span>
                    <span className="inline-flex items-center gap-2 flex-wrap">
                      <span><MathFormula tex="MS_E" /> = <strong className="font-mono">{ph.mse?.toFixed(4)}</strong></span>
                      <span>|</span>
                      <span>درجه آزادی خطا (<MathFormula tex="df_E" />) = <strong className="font-mono">{ph.dfE}</strong></span>
                    </span>
                  </div>
                )}

                <p className="text-xs text-slate-500 dark:text-slate-400 p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/50 dark:border-slate-800 flex items-center justify-between flex-wrap gap-2">
                  {isDunnett ? (
                    <span>در آزمون دانت، هر یک از تیمارها منحصراً با تیمار شاهد ({ph.controlName}) مقایسه می‌شوند.</span>
                  ) : (
                    <span>بر اساس اصل ناهم‌پوشانی کلیک ماکسیمال: میانگین‌هایی که حداقل در یک حرف انگلیسی اشتراک دارند، فاقد تفاوت معنی‌دار آماری در سطح ۵٪ هستند.</span>
                  )}
                  {isDunnett && <BookRefLink label="بخش ۳-۷-۵: دانت" page={42} />}
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
