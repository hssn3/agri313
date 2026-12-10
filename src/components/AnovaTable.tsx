import React, { useState } from 'react';
import type { AnovaResult } from '../types/index.js';
import { useBookRef, BookRefLink } from '../contexts/BookRefContext';
import {
  MathFormula,
  FormulaSymbolChips,
  BilingualGlossaryBox,
  MATH_SYMBOLS,
  extractFormulaSymbols,
} from './MathFormula';

interface Props { results: Record<string, AnovaResult> }

const SIG_BADGE: Record<string, string> = {
  '**': 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200 border border-green-300',
  '*':  'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-200 border border-yellow-300',
  'ns': 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

function getMissingPlotSymbols(formulaTex: string) {
  const keys: string[] = ['Y_miss'];
  if (/\bR\b/.test(formulaTex)) keys.push('R_miss');
  if (/\bC\b/.test(formulaTex)) keys.push('C_miss');
  if (/\bB\b/.test(formulaTex)) keys.push('B_miss');
  if (/\bT\b/.test(formulaTex)) keys.push('T_miss');
  if (/\bW\b/.test(formulaTex)) keys.push('W_miss');
  if (/\(AB\)_\{ij\}/.test(formulaTex)) keys.push('AB_ij');
  if (/\bA_i\b/.test(formulaTex)) keys.push('A_i');
  if (/G'/.test(formulaTex)) keys.push('G_prime');
  if (/\br\b/.test(formulaTex)) keys.push(/\bR\b/.test(formulaTex) ? 'r_lsd' : 'r');
  if (/\bt\b/.test(formulaTex)) keys.push('t');
  if (/\bb\b/.test(formulaTex)) keys.push('b');
  return keys.map(k => MATH_SYMBOLS[k]).filter(Boolean);
}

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
          <span>📊 جدول تجزیه واریانس (ANOVA — Analysis of Variance)</span>
          {showBookRef && (
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
              — بر اساس کتاب دکتر سیدعلی پیغمبری
            </span>
          )}
        </h3>
      </div>

      {Object.values(results).map(res => {
        const isFormulasOpen = !!showFormulaSteps[res.traitName];
        const isLatinSquare = res.sources.some(s => s.source.includes('ردیف') || s.source.includes('Row'));
        const glossaryKeys = [
          'SOV', 'df', 'SS', 'MS', 'EMS', 'F', 'CF', 'G', 'y_bar', 'CV', 'sigma',
          ...(res.relativeEfficiency != null ? ['RE'] : []),
          ...(res.relativeEfficiencyCrd != null ? ['RE_CRD'] : []),
          ...(res.cvA != null ? ['CV_a', 'CV_b', 'MS_Ea', 'MS_Eb', 'S_d_bar', 'LSD'] : []),
          ...(res.subsampling ? ['s', 'SS_EU', 'SS_ES', 'MS_E', 'MS_ES', 'S_X_bar', 'S_d_bar'] : []),
        ];

        return (
          <div key={res.traitName} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
            {/* هدر صفت و شاخص‌های کلیدی با عنوان فارسی و مخفف انگلیسی */}
            <div className="px-4 sm:px-5 py-3 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-black text-slate-800 dark:text-white text-base">صفت: {res.traitName}</span>
                {res.bookCitation && (
                  <BookRefLink label={res.bookCitation} page={res.bookPage} />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                {res.cf != null && (
                  <span
                    className="px-2.5 py-1 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700"
                    title="ضریب تصحیح — Correction Factor (مربع مجموع کل تقسیم بر تعداد کل مشاهدات)"
                  >
                    <strong className="text-slate-600 dark:text-slate-300">ضریب تصحیح (CF):</strong>{' '}
                    <span className="font-mono font-bold">{res.cf.toFixed(2)}</span>
                  </span>
                )}
                {res.grandMean != null && (
                  <span
                    className="px-2.5 py-1 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700"
                    title="میانگین کل مشاهدات — Grand Mean"
                  >
                    <strong className="text-slate-600 dark:text-slate-300">
                      میانگین کل (<MathFormula tex="\bar{y}" />):
                    </strong>{' '}
                    <span className="font-mono font-bold">{res.grandMean.toFixed(2)}</span>
                  </span>
                )}
                {res.cv != null && (
                  <span
                    className="px-2.5 py-1 bg-emerald-50 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200 rounded-lg border border-emerald-300 font-bold"
                    title="ضریب تغییرات آزمایشی — Coefficient of Variation"
                  >
                    ضریب تغییرات (CV): <span className="font-mono">{res.cv.toFixed(2)}%</span>
                  </span>
                )}
                {res.cvA != null && (
                  <span
                    className="px-2.5 py-1 bg-blue-50 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200 rounded-lg border border-blue-200"
                    title="ضریب تغییرات کرت اصلی (خطای الف) — Main-Plot Coefficient of Variation"
                  >
                    <MathFormula tex="CV_a" className="font-bold" /> (کرت اصلی):{' '}
                    <span className="font-mono font-bold">{res.cvA.toFixed(2)}%</span>
                  </span>
                )}
                {res.cvB != null && (
                  <span
                    className="px-2.5 py-1 bg-purple-50 text-purple-800 dark:bg-purple-900/40 dark:text-purple-200 rounded-lg border border-purple-200"
                    title="ضریب تغییرات کرت فرعی (خطای ب) — Sub-Plot Coefficient of Variation"
                  >
                    <MathFormula tex="CV_b" className="font-bold" /> (کرت فرعی):{' '}
                    <span className="font-mono font-bold">{res.cvB.toFixed(2)}%</span>
                  </span>
                )}
                {res.relativeEfficiency != null && (
                  <span
                    className="px-2.5 py-1 bg-amber-50 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200 rounded-lg border border-amber-300 font-bold"
                    title="کارآیی (سودمندی) نسبی طرح نسبت به طرح پایه — Relative Efficiency"
                  >
                    کارآیی نسبی (RE): <span className="font-mono">{res.relativeEfficiency.toFixed(1)}%</span>
                  </span>
                )}
                {res.relativeEfficiencyCol != null && (
                  <span
                    className="px-2.5 py-1 bg-amber-50 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200 rounded-lg border border-amber-200"
                    title="کارآیی نسبی مربع لاتین نسبت به بلوک ستونی — Relative Efficiency vs. Column RCBD"
                  >
                    کارآیی نسبی ستونی (<MathFormula tex="RE_{Col}" />):{' '}
                    <span className="font-mono font-bold">{res.relativeEfficiencyCol.toFixed(1)}%</span>
                  </span>
                )}
                {res.relativeEfficiencyCrd != null && (
                  <span
                    className="px-2.5 py-1 bg-amber-50 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200 rounded-lg border border-amber-200"
                    title="کارآیی نسبی مربع لاتین نسبت به طرح کاملاً تصادفی — Relative Efficiency vs. CRD"
                  >
                    کارآیی نسبی (<MathFormula tex="RE_{CRD}" />):{' '}
                    <span className="font-mono font-bold">{res.relativeEfficiencyCrd.toFixed(1)}%</span>
                  </span>
                )}
                {res.subsampling && (
                  <span
                    className="px-2.5 py-1 bg-indigo-50 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-200 rounded-lg border border-indigo-200 font-bold"
                    title="طرح چندمشاهده‌ای (نمونه‌برداری درون واحد آزمایشی) — Subsampling"
                  >
                    چندمشاهده‌ای (<MathFormula tex={`s = ${res.subsampling.samplesPerUnit}`} />)
                  </span>
                )}
              </div>
            </div>

            {/* هشدار داده گمشده برآورد شده با فرمول ریاضی استاندارد و راهنمای نمادها */}
            {res.missingPlot && (
              <div className="px-4 sm:px-5 py-3 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black">⚠️ برآورد مشاهده گمشده (فرمول یتس / اندرسون):</span>
                    <span>
                      تیمار {res.missingPlot.treatment}
                      {res.missingPlot.row != null && res.missingPlot.col != null
                        ? ` (ردیف ${res.missingPlot.row}، ستون ${res.missingPlot.col})`
                        : res.missingPlot.rep != null
                          ? ` در بلوک ${res.missingPlot.rep}`
                          : ''}
                      {' '}با مقدار برآوردی <strong className="font-mono">{res.missingPlot.estimatedValue}</strong> جایگزین و ۱ درجه آزادی کسر شد.
                    </span>
                    {res.missingPlot.bookNote && (
                      <BookRefLink label={res.missingPlot.bookNote} page={res.missingPlot.bookPage} />
                    )}
                  </div>
                </div>
                <div className="bg-white/80 dark:bg-slate-900/70 rounded-xl border border-amber-200/80 dark:border-amber-800/70 px-3 py-2">
                  <MathFormula
                    tex={res.missingPlot.formulaTex || res.missingPlot.formula}
                    block
                    className="text-sm sm:text-base text-slate-900 dark:text-amber-100"
                  />
                  <FormulaSymbolChips
                    symbols={getMissingPlotSymbols(res.missingPlot.formulaTex || res.missingPlot.formula)}
                  />
                </div>
              </div>
            )}

            {/* هشدار علمی بزرگ‌تر بودن خطای کرت فرعی از کرت اصلی (Split-Plot) */}
            {res.splitPlotErrorNote && (
              <div className="px-4 sm:px-5 py-2.5 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-200 dark:border-rose-800 text-xs text-rose-900 dark:text-rose-200 flex items-center justify-between gap-2 flex-wrap">
                <span>⚠️ {res.splitPlotErrorNote}</span>
                <BookRefLink label="بخش ۱۱-۵: تفکیک RB از خطای ب" page={317} />
              </div>
            )}

            {/* دکمهٔ باز کردن فرمول‌ها و جای‌گذاری عددی */}
            {res.formulaSteps && res.formulaSteps.length > 0 && (
              <div className="px-4 sm:px-5 py-2.5 bg-indigo-50/70 dark:bg-indigo-950/30 border-b border-indigo-100 dark:border-indigo-900/50 flex items-center justify-between flex-wrap gap-2">
                <button
                  onClick={() => toggleFormulas(res.traitName)}
                  className="flex items-center gap-2 text-xs sm:text-sm font-bold text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-200 transition-colors text-right"
                >
                  <span>{isFormulasOpen ? '▼' : '◀'}</span>
                  <span>📐 مشاهده مراحل دقیق محاسبات، فرمول‌های ریاضی و راهنمای نمادها ({res.formulaSteps.length} مرحله)</span>
                </button>
                <span className="text-[11px] text-indigo-600 dark:text-indigo-400">مناسب ارائه کلاسی و دفاع</span>
              </div>
            )}

            {/* کارت مراحل محاسبات با رندر ریاضی استاندارد + توضیح دوزبانه هر نماد */}
            {isFormulasOpen && res.formulaSteps && (
              <div className="p-3.5 sm:p-5 bg-slate-900 text-slate-100 border-b border-slate-800 space-y-4">
                <div className="font-bold text-amber-300 border-b border-slate-700 pb-2 flex items-center justify-between flex-wrap gap-2 text-xs sm:text-sm">
                  <span>✏️ گام‌های محاسبات دستی، فرمول ریاضی استاندارد و جای‌گذاری مقادیر عددی:</span>
                  {res.bookCitation && <BookRefLink label={res.bookCitation} page={res.bookPage} />}
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                  {res.formulaSteps.map((st, sIdx) => {
                    const stepSymbols = extractFormulaSymbols(st.formulaTex, isLatinSquare);
                    return (
                      <div
                        key={sIdx}
                        className="bg-slate-950/85 p-3.5 sm:p-4 rounded-2xl border border-slate-800 flex flex-col gap-2.5 shadow-sm"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-xs sm:text-sm font-black text-indigo-300">
                            {sIdx + 1}. {st.label}
                          </span>
                          <span className="px-2 py-0.5 rounded-lg bg-amber-400/15 border border-amber-400/30 text-amber-300 text-xs font-bold">
                            <MathFormula tex={st.symbol} />
                          </span>
                        </div>

                        {/* فرمول ریاضی واقعی با کسر عمودی و رادیکال استاندارد */}
                        <div className="rounded-xl bg-slate-900/95 border border-slate-800 px-3 py-2.5 text-emerald-300">
                          <MathFormula
                            tex={st.formulaTex}
                            block
                            className="text-base sm:text-lg text-emerald-300"
                          />
                        </div>

                        {/* توضیح دوزبانه (فارسی + انگلیسی) تمام نمادهای به‌کاررفته در همین فرمول */}
                        {stepSymbols.length > 0 && (
                          <div className="space-y-1">
                            <div className="text-[10.5px] font-bold text-slate-400">معنی نمادهای این فرمول:</div>
                            <FormulaSymbolChips symbols={stepSymbols} darkTheme />
                          </div>
                        )}

                        {/* جای‌گذاری عددی واقعی */}
                        <div
                          className="text-slate-200 text-xs sm:text-[13px] font-mono font-bold pt-2 border-t border-slate-800 overflow-x-auto"
                          dir="ltr"
                        >
                          <span className="text-slate-400 mr-1">⇒</span>
                          {st.calculationStr} = <span className="text-yellow-300 text-sm">{st.resultValue}</span>
                        </div>

                        {st.note && (
                          <div className="text-[11px] text-slate-400 leading-relaxed">
                            {st.note}
                          </div>
                        )}
                        {st.bookNote && (
                          <div className="pt-0.5">
                            <BookRefLink label={st.bookNote} page={st.bookPage} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-700 text-white text-xs">
                    {[
                      { label: 'منبع تغییرات (S.O.V)', title: 'Source of Variation — منبع تغییرات' },
                      { label: 'درجه آزادی (df)', title: 'Degrees of Freedom — درجه آزادی' },
                      { label: 'مجموع مربعات (SS)', title: 'Sum of Squares — مجموع مربعات' },
                      { label: 'میانگین مربعات (MS)', title: 'Mean Square — میانگین مربعات (SS ÷ df)' },
                      { label: 'امید ریاضی (EMS)', title: 'Expected Mean Square — امید ریاضی میانگین مربعات' },
                      { label: 'F محاسبه', title: 'Calculated F-Statistic — آماره F محاسبه‌شده' },
                      { label: 'F جدول ۵٪', title: 'Critical F-Value (α = 0.05) — مقدار بحرانی جدول در سطح ۵٪' },
                      { label: 'F جدول ۱٪', title: 'Critical F-Value (α = 0.01) — مقدار بحرانی جدول در سطح ۱٪' },
                      { label: 'معنی‌داری', title: 'Statistical Significance — سطح معنی‌داری آماری' },
                      { label: 'احتمال (p-value)', title: 'Probability Value — سطح احتمال خطا' },
                    ].map(h => (
                      <th key={h.label} title={h.title} className="px-3.5 py-2.5 text-right font-bold whitespace-nowrap">
                        {h.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {res.sources.map((s, i) => {
                    const isTotal = s.source.includes('کل');
                    const isError = s.source.includes('خطا') || s.source.toLowerCase().includes('error');
                    return (
                      <tr key={i} className={`border-b border-slate-100 dark:border-slate-800 ${isTotal ? 'bg-slate-50 dark:bg-slate-800/50 font-bold' : isError ? 'bg-orange-50/30 dark:bg-orange-900/10' : 'bg-white dark:bg-slate-900'}`}>
                        <td className="px-3.5 py-2 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">{s.source}</td>
                        <td className="px-3.5 py-2 text-center font-mono">{s.df}</td>
                        <td className="px-3.5 py-2 text-center font-mono">{s.ss.toFixed(4)}</td>
                        <td className="px-3.5 py-2 text-center font-mono">{s.ms > 0 ? s.ms.toFixed(4) : '-'}</td>
                        <td className="px-3.5 py-2 text-center text-xs sm:text-sm text-slate-600 dark:text-slate-300" dir="ltr">
                          {s.ems ? <MathFormula tex={s.ems} /> : '—'}
                        </td>
                        <td className="px-3.5 py-2 text-center font-mono font-bold text-slate-900 dark:text-white">{s.fCalc > 0 ? s.fCalc.toFixed(3) : '-'}</td>
                        <td className="px-3.5 py-2 text-center font-mono text-slate-500">{s.fTab05 > 0 ? s.fTab05.toFixed(3) : '-'}</td>
                        <td className="px-3.5 py-2 text-center font-mono text-slate-500">{s.fTab01 > 0 ? s.fTab01.toFixed(3) : '-'}</td>
                        <td className="px-3.5 py-2 text-center">
                          {s.fCalc > 0 && (
                            <span className={`px-2 py-0.5 rounded-full text-xs font-black ${SIG_BADGE[s.significance]}`}>
                              {s.significance}
                            </span>
                          )}
                        </td>
                        <td className="px-3.5 py-2 text-center font-mono text-slate-500 text-xs">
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
              <div className="p-4 bg-indigo-50/40 dark:bg-indigo-950/20 border-t border-indigo-200/70 dark:border-indigo-900/50 space-y-2.5 text-xs">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h4 className="font-black text-indigo-900 dark:text-indigo-200">
                    🔬 خلاصه تجزیه چندمشاهده‌ای (نمونه‌برداری درون واحد آزمایشی — Subsampling)
                  </h4>
                  <BookRefLink label="بخش ۳-۹ و ۴-۸: تجزیه داده‌های چندمشاهده‌ای" page={47} />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-indigo-100 dark:border-indigo-900/40 text-center">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">واحدهای آزمایشی (EU)</div>
                    <div className="font-mono font-black text-slate-800 dark:text-white mt-0.5">
                      {res.subsampling.experimentalUnits} (<MathFormula tex={`s = ${res.subsampling.samplesPerUnit}`} />)
                    </div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-indigo-100 dark:border-indigo-900/40 text-center">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      مجموع مربعات واحدها (<MathFormula tex="SS_{EU}" />)
                    </div>
                    <div className="font-mono font-black text-slate-800 dark:text-white mt-0.5">
                      {res.subsampling.ssEU.toFixed(3)} (df={res.subsampling.dfEU})
                    </div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-indigo-100 dark:border-indigo-900/40 text-center">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      خطای آزمایشی (<MathFormula tex="MS_E" />)
                    </div>
                    <div className="font-mono font-black text-indigo-700 dark:text-indigo-300 mt-0.5">
                      {res.subsampling.msExperimentalError.toFixed(4)}
                    </div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-indigo-100 dark:border-indigo-900/40 text-center">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      خطای نمونه‌برداری (<MathFormula tex="MS_{ES}" />)
                    </div>
                    <div className="font-mono font-black text-slate-700 dark:text-slate-300 mt-0.5">
                      {res.subsampling.msSamplingError.toFixed(4)}
                    </div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-indigo-100 dark:border-indigo-900/40 text-center">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      خطای معیار میانگین (<MathFormula tex="S_{\bar{X}}" />)
                    </div>
                    <div className="font-mono font-black text-emerald-700 dark:text-emerald-300 mt-0.5">
                      {res.subsampling.seMean.toFixed(4)}
                    </div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-indigo-100 dark:border-indigo-900/40 text-center">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      خطای معیار تفاضل (<MathFormula tex="S_{\bar{d}}" />)
                    </div>
                    <div className="font-mono font-black text-emerald-700 dark:text-emerald-300 mt-0.5">
                      {res.subsampling.seDiff.toFixed(4)}
                    </div>
                  </div>
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  آزمون اثر تیمارها و مقایسه میانگین‌ها بر مبنای <strong>خطای آزمایشی (بین واحدها، <MathFormula tex="MS_E" />)</strong> انجام شده است. نسبت{' '}
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 font-bold">
                    <MathFormula tex={`F_E = \\frac{MS_E}{MS_{ES}} = ${res.subsampling.fExperimentalError.toFixed(2)}`} />
                  </span>{' '}
                  میزان تنوع بین واحدهای آزمایشی نسبت به خطای نمونه‌برداری درون واحدها را نشان می‌دهد.
                </p>
              </div>
            )}

            {/* جدول ۴ خطای استاندارد مقایسه میانگین در طرح کرت‌های خردشده (Split-Plot) */}
            {res.splitPlotSE && res.splitPlotSE.length > 0 && (
              <div className="p-4 bg-rose-50/40 dark:bg-rose-950/20 border-t border-rose-200/70 dark:border-rose-900/50 space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h4 className="text-xs sm:text-sm font-black text-rose-800 dark:text-rose-200">
                    📐 خطاهای استاندارد چهارگانه مقایسه میانگین‌ها در طرح کرت‌های خردشده (
                    <MathFormula tex="S_{\bar{d}}" /> و <MathFormula tex="LSD_{5\%}" />)
                  </h4>
                  <BookRefLink label="بخش ۱۱-۶: مقایسه میانگین در کرت‌های خردشده" page={322} />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-rose-900/80 text-white">
                        <th className="px-3 py-2 text-right font-bold">نوع مقایسه</th>
                        <th className="px-3 py-2 text-center font-bold">فرمول ریاضی (<MathFormula tex="S_{\bar{d}}" />)</th>
                        <th className="px-3 py-2 text-center font-bold">مقدار <MathFormula tex="S_{\bar{d}}" /></th>
                        <th className="px-3 py-2 text-center font-bold">حداقل اختلاف (LSD 5%)</th>
                        <th className="px-3 py-2 text-center font-bold">درجه آزادی (df)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {res.splitPlotSE.map((row, idx) => (
                        <tr key={idx} className="border-b border-rose-100 dark:border-rose-900/40">
                          <td className="px-3 py-2 font-bold text-slate-700 dark:text-slate-200">{row.label}</td>
                          <td className="px-3 py-2 text-center text-sm text-slate-800 dark:text-slate-200">
                            <MathFormula tex={row.formulaTex || row.formula} />
                          </td>
                          <td className="px-3 py-2 text-center font-mono font-bold text-indigo-700 dark:text-indigo-300">{row.seDiff.toFixed(4)}</td>
                          <td className="px-3 py-2 text-center font-mono font-bold text-emerald-700 dark:text-emerald-300">{row.lsd05.toFixed(4)}</td>
                          <td className="px-3 py-2 text-center font-mono text-slate-600 dark:text-slate-300">{row.dfLabel}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <FormulaSymbolChips
                  symbols={[
                    MATH_SYMBOLS.S_d_bar,
                    MATH_SYMBOLS.MS_Ea,
                    MATH_SYMBOLS.MS_Eb,
                    MATH_SYMBOLS.a,
                    MATH_SYMBOLS.b,
                    MATH_SYMBOLS.r,
                    MATH_SYMBOLS.LSD,
                  ]}
                />
              </div>
            )}

            {/* راهنمای کامل دوزبانه مخفف‌ها و نمادهای جدول تجزیه واریانس */}
            <div className="p-3 sm:p-4 border-t border-slate-100 dark:border-slate-800">
              <BilingualGlossaryBox
                title="📖 راهنمای نمادها و مخفف‌های جدول تجزیه واریانس (فارسی و انگلیسی)"
                symbolKeys={glossaryKeys}
              />
            </div>

            <div className="px-4 sm:px-5 py-2.5 bg-slate-50 dark:bg-slate-800 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap gap-4">
                <span><span className="font-black text-green-700 dark:text-green-400">**</span> بسیار معنی‌دار در سطح ۱٪ (p &lt; 0.01)</span>
                <span><span className="font-black text-yellow-700 dark:text-yellow-400">*</span> معنی‌دار در سطح ۵٪ (p &lt; 0.05)</span>
                <span><span className="font-black text-slate-500">ns</span> غیرمعنی‌دار (Non-Significant)</span>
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
