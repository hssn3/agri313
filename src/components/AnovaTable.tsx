import React, { useState } from 'react';
import type { AnovaResult } from '../types/index.js';
import { useBookRef, BookRefLink } from '../contexts/BookRefContext';

interface Props { results: Record<string, AnovaResult> }

const SIG_BADGE: Record<string, string> = {
  '**': 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200 border border-green-300',
  '*':  'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-200 border border-yellow-300',
  'ns': 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

export const AnovaTable: React.FC<Props> = ({ results }) => {
  const { showBookRef } = useBookRef();
  const [showFormulaSteps, setShowFormulaSteps] = useState<Record<string, boolean>>({});

  const toggleFormulas = (traitName: string) => {
    setShowFormulaSteps(prev => ({ ...prev, [traitName]: !prev[traitName] }));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-xl font-black text-slate-800 dark:text-white flex items-center gap-2">
          <span>📊 جدول تجزیه واریانس (ANOVA)</span>
          {showBookRef && (
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
              — بر اساس کتاب دکتر سیدعلی پیغمبری
            </span>
          )}
        </h3>
      </div>

      {Object.values(results).map(res => {
        const isFormulasOpen = !!showFormulaSteps[res.traitName];
        return (
          <div key={res.traitName} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
            {/* هدر صفت و شاخص‌های کلیدی */}
            <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-black text-slate-800 dark:text-white text-base">صفت: {res.traitName}</span>
                {res.bookCitation && (
                  <BookRefLink label={res.bookCitation} page={res.bookPage} />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                {res.cf != null && (
                  <span className="px-2.5 py-1 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 font-mono">
                    <strong className="text-slate-600 dark:text-slate-400">CF:</strong> {res.cf.toFixed(2)}
                  </span>
                )}
                {res.grandMean != null && (
                  <span className="px-2.5 py-1 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 font-mono">
                    <strong className="text-slate-600 dark:text-slate-400">میانگین کل (X̄):</strong> {res.grandMean.toFixed(2)}
                  </span>
                )}
                {res.cv != null && (
                  <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200 rounded-lg border border-emerald-300 font-mono font-bold">
                    CV: {res.cv.toFixed(2)}%
                  </span>
                )}
                {res.cvA != null && (
                  <span className="px-2.5 py-1 bg-blue-50 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200 rounded-lg border border-blue-200 font-mono">
                    CV(a): {res.cvA.toFixed(2)}%
                  </span>
                )}
                {res.cvB != null && (
                  <span className="px-2.5 py-1 bg-purple-50 text-purple-800 dark:bg-purple-900/40 dark:text-purple-200 rounded-lg border border-purple-200 font-mono">
                    CV(b): {res.cvB.toFixed(2)}%
                  </span>
                )}
                {res.relativeEfficiency != null && (
                  <span className="px-2.5 py-1 bg-amber-50 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200 rounded-lg border border-amber-300 font-mono font-bold" title="کارآیی نسبی طرح نسبت به طرح پایه">
                    کارآیی نسبی (RE): {res.relativeEfficiency.toFixed(1)}%
                  </span>
                )}
                {res.relativeEfficiencyCol != null && (
                  <span className="px-2.5 py-1 bg-amber-50 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200 rounded-lg border border-amber-200 font-mono" title="کارآیی نسبی مربع لاتین نسبت به RCBD ستونی">
                    RE(ستونی): {res.relativeEfficiencyCol.toFixed(1)}%
                  </span>
                )}
                {res.relativeEfficiencyCrd != null && (
                  <span className="px-2.5 py-1 bg-amber-50 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200 rounded-lg border border-amber-200 font-mono" title="کارآیی نسبی مربع لاتین نسبت به CRD">
                    RE(CRD): {res.relativeEfficiencyCrd.toFixed(1)}%
                  </span>
                )}
                {res.subsampling && (
                  <span className="px-2.5 py-1 bg-indigo-50 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-200 rounded-lg border border-indigo-200 font-mono font-bold" title="طرح چندمشاهده‌ای (نمونه‌برداری درون واحد آزمایشی)">
                    چندمشاهده‌ای (s={res.subsampling.samplesPerUnit})
                  </span>
                )}
              </div>
            </div>

            {/* هشدار داده گمشده برآورد شده */}
            {res.missingPlot && (
              <div className="px-5 py-2.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold">⚠️ برآورد مشاهده گمشده یتس:</span>
                  <span>
                    تیمار {res.missingPlot.treatment}
                    {res.missingPlot.row != null && res.missingPlot.col != null
                      ? ` (ردیف ${res.missingPlot.row}، ستون ${res.missingPlot.col})`
                      : res.missingPlot.rep != null
                        ? ` در بلوک ${res.missingPlot.rep}`
                        : ''}
                    {' '}با مقدار برآوردی <strong>{res.missingPlot.estimatedValue}</strong> جایگزین و ۱ درجه آزادی کسر شد.
                  </span>
                  {res.missingPlot.bookNote && (
                    <BookRefLink label={res.missingPlot.bookNote} page={res.missingPlot.bookPage} />
                  )}
                </div>
                <span className="font-mono bg-white/60 dark:bg-black/20 px-2 py-0.5 rounded" dir="ltr">{res.missingPlot.formula}</span>
              </div>
            )}

            {/* هشدار علمی بزرگ‌تر بودن خطای کرت فرعی از کرت اصلی (Split-Plot) */}
            {res.splitPlotErrorNote && (
              <div className="px-5 py-2.5 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-200 dark:border-rose-800 text-xs text-rose-900 dark:text-rose-200 flex items-center justify-between gap-2 flex-wrap">
                <span>⚠️ {res.splitPlotErrorNote}</span>
                <BookRefLink label="بخش ۱۱-۵: تفکیک RB از خطای ب" page={317} />
              </div>
            )}

            {/* دکمهٔ باز کردن فرمول‌ها و جای‌گذاری عددی */}
            {res.formulaSteps && res.formulaSteps.length > 0 && (
              <div className="px-5 py-2 bg-indigo-50/70 dark:bg-indigo-950/30 border-b border-indigo-100 dark:border-indigo-900/50 flex items-center justify-between">
                <button
                  onClick={() => toggleFormulas(res.traitName)}
                  className="flex items-center gap-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 transition-colors"
                >
                  <span>{isFormulasOpen ? '▼' : '◀'}</span>
                  <span>📐 مشاهده مراحل دقیق محاسبات و جای‌گذاری عددی فرمول‌ها ({res.formulaSteps.length} مرحله)</span>
                </button>
                <span className="text-[11px] text-indigo-500">مناسب برای ارائه کلاسی و دفاع</span>
              </div>
            )}

            {/* کارت مراحل محاسبات با مقادیر واقعی */}
            {isFormulasOpen && res.formulaSteps && (
              <div className="p-4 bg-slate-900 text-slate-200 border-b border-slate-800 space-y-3 font-mono text-xs">
                <div className="font-bold text-amber-300 mb-2 border-b border-slate-700 pb-1 flex items-center justify-between flex-wrap gap-2">
                  <span>✏️ گام‌های محاسبات دستی و جای‌گذاری مقادیر عددی:</span>
                  {res.bookCitation && <BookRefLink label={res.bookCitation} page={res.bookPage} />}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {res.formulaSteps.map((st, sIdx) => (
                    <div key={sIdx} className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 space-y-1">
                      <div className="flex items-center justify-between text-indigo-400 font-bold">
                        <span>{sIdx + 1}. {st.label}</span>
                        <span className="text-amber-400">{st.symbol}</span>
                      </div>
                      <div className="text-emerald-400 text-[11px] font-sans" dir="ltr">
                        {st.formulaTex}
                      </div>
                      <div className="text-slate-300 text-xs font-bold pt-1 border-t border-slate-800" dir="ltr">
                        👉 {st.calculationStr} = <span className="text-yellow-300">{st.resultValue}</span>
                      </div>
                      {st.note && (
                        <div className="text-[10px] text-slate-400 font-sans pt-1">
                          {st.note}
                        </div>
                      )}
                      {st.bookNote && (
                        <div className="pt-1 font-sans">
                          <BookRefLink label={st.bookNote} page={st.bookPage} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-700 text-white text-xs">
                    {['منبع تغییرات (S.O.V)','df','SS','MS','امید ریاضی (EMS)','F محاسبه','F جدول ۵٪','F جدول ۱٪','معنی‌داری','p-value'].map(h => (
                      <th key={h} className="px-4 py-2.5 text-right font-bold whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {res.sources.map((s, i) => {
                    const isTotal = s.source.includes('کل');
                    const isError = s.source.includes('خطا') || s.source.toLowerCase().includes('error');
                    return (
                      <tr key={i} className={`border-b border-slate-100 dark:border-slate-800 ${isTotal ? 'bg-slate-50 dark:bg-slate-800/50 font-bold' : isError ? 'bg-orange-50/30 dark:bg-orange-900/10' : 'bg-white dark:bg-slate-900'}`}>
                        <td className="px-4 py-2 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">{s.source}</td>
                        <td className="px-4 py-2 text-center font-mono">{s.df}</td>
                        <td className="px-4 py-2 text-center font-mono">{s.ss.toFixed(4)}</td>
                        <td className="px-4 py-2 text-center font-mono">{s.ms > 0 ? s.ms.toFixed(4) : '-'}</td>
                        <td className="px-4 py-2 text-center font-mono text-xs text-slate-500" dir="ltr">{s.ems || '—'}</td>
                        <td className="px-4 py-2 text-center font-mono font-bold text-slate-900 dark:text-white">{s.fCalc > 0 ? s.fCalc.toFixed(3) : '-'}</td>
                        <td className="px-4 py-2 text-center font-mono text-slate-500">{s.fTab05 > 0 ? s.fTab05.toFixed(3) : '-'}</td>
                        <td className="px-4 py-2 text-center font-mono text-slate-500">{s.fTab01 > 0 ? s.fTab01.toFixed(3) : '-'}</td>
                        <td className="px-4 py-2 text-center">
                          {s.fCalc > 0 && (
                            <span className={`px-2 py-0.5 rounded-full text-xs font-black ${SIG_BADGE[s.significance]}`}>
                              {s.significance}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2 text-center font-mono text-slate-500 text-xs">
                          {s.fCalc > 0 ? (s.pValue < 0.0001 ? '<0.0001' : s.pValue.toFixed(4)) : '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* جدول خلاصه تجزیه چندمشاهده‌ای (Subsampling — بخش ۳-۹ و ۴-۷ کتاب) */}
            {res.subsampling && (
              <div className="p-4 bg-indigo-50/40 dark:bg-indigo-950/20 border-t border-indigo-200/70 dark:border-indigo-900/50 space-y-2 text-xs">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h4 className="font-black text-indigo-900 dark:text-indigo-200">
                    🔬 خلاصه تجزیه چندمشاهده‌ای (نمونه‌برداری درون واحد آزمایشی — Subsampling)
                  </h4>
                  <BookRefLink label="بخش ۳-۹ و ۴-۸: تجزیه داده‌های چندمشاهده‌ای" page={47} />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 font-mono">
                  <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-indigo-100 dark:border-indigo-900/40 text-center">
                    <div className="text-[10px] text-slate-400 font-sans">واحدهای آزمایشی</div>
                    <div className="font-black text-slate-800 dark:text-white">{res.subsampling.experimentalUnits} (s={res.subsampling.samplesPerUnit})</div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-indigo-100 dark:border-indigo-900/40 text-center">
                    <div className="text-[10px] text-slate-400 font-sans">SS واحدها (SS_EU)</div>
                    <div className="font-black text-slate-800 dark:text-white">{res.subsampling.ssEU.toFixed(3)} (df={res.subsampling.dfEU})</div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-indigo-100 dark:border-indigo-900/40 text-center">
                    <div className="text-[10px] text-slate-400 font-sans">MS خطای آزمایشی</div>
                    <div className="font-black text-indigo-700 dark:text-indigo-300">{res.subsampling.msExperimentalError.toFixed(4)}</div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-indigo-100 dark:border-indigo-900/40 text-center">
                    <div className="text-[10px] text-slate-400 font-sans">MS نمونه‌برداری</div>
                    <div className="font-black text-slate-700 dark:text-slate-300">{res.subsampling.msSamplingError.toFixed(4)}</div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-indigo-100 dark:border-indigo-900/40 text-center">
                    <div className="text-[10px] text-slate-400 font-sans">S_X̄ (میانگین)</div>
                    <div className="font-black text-emerald-700 dark:text-emerald-300">{res.subsampling.seMean.toFixed(4)}</div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-indigo-100 dark:border-indigo-900/40 text-center">
                    <div className="text-[10px] text-slate-400 font-sans">S_d̄ (تفاضل)</div>
                    <div className="font-black text-emerald-700 dark:text-emerald-300">{res.subsampling.seDiff.toFixed(4)}</div>
                  </div>
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  آزمون اثر تیمارها و مقایسه میانگین‌ها بر مبنای <strong>خطای آزمایشی (بین واحدها، MS_E)</strong> انجام شده است. نسبت{' '}
                  <span className="font-mono font-bold">F_E = MS_E / MS_ES = {res.subsampling.fExperimentalError.toFixed(2)}</span>{' '}
                  میزان تنوع بین واحدهای آزمایشی نسبت به خطای نمونه‌برداری درون واحدها را نشان می‌دهد.
                </p>
              </div>
            )}

            {/* جدول ۴ خطای استاندارد مقایسه میانگین در طرح کرت‌های خردشده (Split-Plot) */}
            {res.splitPlotSE && res.splitPlotSE.length > 0 && (
              <div className="p-4 bg-rose-50/40 dark:bg-rose-950/20 border-t border-rose-200/70 dark:border-rose-900/50 space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h4 className="text-xs font-black text-rose-800 dark:text-rose-200">
                    📐 خطاهای استاندارد چهارگانه مقایسه میانگین‌ها در طرح کرت‌های خردشده (S_d̄ و LSD 5%)
                  </h4>
                  <BookRefLink label="بخش ۱۱-۶: مقایسه میانگین در کرت‌های خردشده" page={322} />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-rose-900/80 text-white">
                        <th className="px-3 py-1.5 text-right font-bold">نوع مقایسه</th>
                        <th className="px-3 py-1.5 text-center font-bold">فرمول S_d̄</th>
                        <th className="px-3 py-1.5 text-center font-bold">S_d̄</th>
                        <th className="px-3 py-1.5 text-center font-bold">LSD (5%)</th>
                        <th className="px-3 py-1.5 text-center font-bold">df</th>
                      </tr>
                    </thead>
                    <tbody>
                      {res.splitPlotSE.map((row, idx) => (
                        <tr key={idx} className="border-b border-rose-100 dark:border-rose-900/40">
                          <td className="px-3 py-1.5 font-bold text-slate-700 dark:text-slate-200">{row.label}</td>
                          <td className="px-3 py-1.5 text-center font-mono text-[11px] text-slate-600 dark:text-slate-300" dir="ltr">{row.formula}</td>
                          <td className="px-3 py-1.5 text-center font-mono font-bold text-indigo-700 dark:text-indigo-300">{row.seDiff.toFixed(4)}</td>
                          <td className="px-3 py-1.5 text-center font-mono font-bold text-emerald-700 dark:text-emerald-300">{row.lsd05.toFixed(4)}</td>
                          <td className="px-3 py-1.5 text-center font-mono text-slate-500">{row.dfLabel}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-800 text-xs text-slate-500 flex flex-wrap items-center justify-between border-t border-slate-100 dark:border-slate-800">
              <div className="flex gap-4">
                <span><span className="font-black text-green-700 dark:text-green-400">**</span> بسیار معنی‌دار در سطح ۱٪</span>
                <span><span className="font-black text-yellow-700 dark:text-yellow-400">*</span> معنی‌دار در سطح ۵٪</span>
                <span><span className="font-black text-slate-500">ns</span> اختلاف غیرمعنی‌دار</span>
              </div>
              <span className="text-slate-400">
                {showBookRef
                  ? 'محاسبات آماری منطبق بر الگوریتم‌های استاندارد کتاب دکتر سیدعلی پیغمبری'
                  : 'محاسبات آماری استاندارد طرح‌های آزمایشی کشاورزی'}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
