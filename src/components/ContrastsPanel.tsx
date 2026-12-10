import React, { useState, useMemo, useEffect } from 'react';
import type { DataRow, ExperimentalConfig, AnalysisResult, OrthogonalContrast } from '../types/index.js';
import { StatsEngine } from '../engine/statsEngine';
import { BookRefLink } from '../contexts/BookRefContext';
import { MathFormula, FormulaSymbolChips, MATH_SYMBOLS } from './MathFormula';

interface Props {
  data: DataRow[];
  config: ExperimentalConfig;
  result: AnalysisResult;
}

interface DraftContrast {
  id: string;
  name: string;
  coeffs: Record<string, number>;
}

const POLY_PRESETS: Record<number, { linear: number[]; quadratic?: number[]; cubic?: number[] }> = {
  3: { linear: [-1, 0, 1], quadratic: [1, -2, 1] },
  4: { linear: [-3, -1, 1, 3], quadratic: [1, -1, -1, 1], cubic: [-1, 3, -3, 1] },
  5: { linear: [-2, -1, 0, 1, 2], quadratic: [2, -1, -2, -1, 2], cubic: [-1, 2, 0, -2, 1] },
  6: { linear: [-5, -3, -1, 1, 3, 5], quadratic: [5, -1, -4, -4, -1, 5] },
};

const SIG_BADGE: Record<string, string> = {
  '**': 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200',
  '*': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-200',
  'ns': 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

export const ContrastsPanel: React.FC<Props> = ({ data, config, result }) => {
  const traits = Object.keys(result.anovaResults);
  const [activeTrait, setActiveTrait] = useState(traits[0] || '');

  const treatments = useMemo(() => {
    const set = new Set<string>();
    data.forEach(d => set.add(d.treatment));
    return Array.from(set);
  }, [data]);

  const buildDefaultContrasts = (): DraftContrast[] => {
    const t = treatments.length;
    if (t < 2) return [];
    const list: DraftContrast[] = [];

    // 1) شاهد در برابر سایر تیمارها
    const ctrlCoeffs: Record<string, number> = {};
    treatments.forEach((tr, idx) => {
      ctrlCoeffs[tr] = idx === 0 ? -(t - 1) : 1;
    });
    list.push({ id: 'c_ctrl', name: `${treatments[0]} در برابر سایر تیمارها`, coeffs: ctrlCoeffs });

    // 2) روند خطی و درجه دوم در صورت موجود بودن در جدول ضرایب متعامد
    const poly = POLY_PRESETS[t];
    if (poly) {
      const lin: Record<string, number> = {};
      treatments.forEach((tr, idx) => { lin[tr] = poly.linear[idx]; });
      list.push({ id: 'c_lin', name: 'روند خطی (Linear)', coeffs: lin });

      if (poly.quadratic) {
        const quad: Record<string, number> = {};
        treatments.forEach((tr, idx) => { quad[tr] = poly.quadratic![idx]; });
        list.push({ id: 'c_quad', name: 'روند درجه دوم (Quadratic)', coeffs: quad });
      }
    }
    return list;
  };

  const [contrasts, setContrasts] = useState<DraftContrast[]>(buildDefaultContrasts);
  const currentTrait = traits.includes(activeTrait) ? activeTrait : (traits[0] || '');
  const treatmentsKey = treatments.join('|');

  useEffect(() => {
    setContrasts(buildDefaultContrasts());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [treatmentsKey]);

  const anova = result.anovaResults[currentTrait];
  const errRows = anova?.sources.filter(s =>
    (s.source.includes('خطا') || s.source.toLowerCase().includes('error')) &&
    !s.source.includes('نمونه‌برداری') &&
    !s.source.toLowerCase().includes('sampling')
  ) ?? [];
  const errSrc = errRows.length > 1 ? errRows[errRows.length - 1] : errRows[0];
  const mse = errSrc?.ms ?? 0;
  const dfE = errSrc?.df ?? 1;
  const r = Math.max(1, Math.round(data.length / Math.max(1, treatments.length)));

  const computed: (OrthogonalContrast & { sumCoeffs: number; isValid: boolean })[] = useMemo(() => {
    if (!anova || treatments.length < 2) return [];
    const res = StatsEngine.calculateContrasts(
      data,
      currentTrait,
      contrasts.map(c => ({ name: c.name, coeffs: c.coeffs })),
      mse,
      dfE,
      r
    );
    return res.map((item, idx) => {
      const cVals = treatments.map(tr => contrasts[idx]?.coeffs[tr] ?? 0);
      const sumCoeffs = cVals.reduce((a, b) => a + b, 0);
      const hasNonZero = cVals.some(v => v !== 0);
      return { ...item, sumCoeffs, isValid: Math.abs(sumCoeffs) < 1e-6 && hasNonZero };
    });
  }, [data, currentTrait, contrasts, mse, dfE, r, anova, treatments]);

  // بررسی تعامد جفتی بین کنتراست‌های معتبر
  const orthogonalityPairs = useMemo(() => {
    const pairs: { a: string; b: string; dot: number; orthogonal: boolean }[] = [];
    for (let i = 0; i < contrasts.length; i++) {
      for (let j = i + 1; j < contrasts.length; j++) {
        let dot = 0;
        treatments.forEach(tr => {
          dot += (contrasts[i].coeffs[tr] ?? 0) * (contrasts[j].coeffs[tr] ?? 0);
        });
        pairs.push({
          a: contrasts[i].name,
          b: contrasts[j].name,
          dot: Math.round(dot * 1000) / 1000,
          orthogonal: Math.abs(dot) < 1e-6,
        });
      }
    }
    return pairs;
  }, [contrasts, treatments]);

  const updateCoeff = (id: string, tr: string, val: string) => {
    const num = parseFloat(val);
    setContrasts(prev => prev.map(c => c.id === id ? { ...c, coeffs: { ...c.coeffs, [tr]: isNaN(num) ? 0 : num } } : c));
  };

  const updateName = (id: string, name: string) => {
    setContrasts(prev => prev.map(c => c.id === id ? { ...c, name } : c));
  };

  const addContrast = () => {
    const zero: Record<string, number> = {};
    treatments.forEach(tr => { zero[tr] = 0; });
    if (treatments.length >= 2) {
      zero[treatments[0]] = 1;
      zero[treatments[1]] = -1;
    }
    setContrasts(prev => [...prev, { id: `c_${Date.now()}`, name: `مقایسه گروهی ${prev.length + 1}`, coeffs: zero }]);
  };

  const removeContrast = (id: string) => {
    setContrasts(prev => prev.filter(c => c.id !== id));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-xl font-black text-slate-800 dark:text-white flex items-center gap-2">
            ⚖️ مقایسه‌های گروهی و ارتوگونال (Orthogonal Contrasts)
          </h3>
          <p className="text-xs text-slate-500 mt-1 flex items-center flex-wrap gap-1">
            <span>تفکیک درجات آزادی تیمار به مقایسه‌های تک‌درجه‌آزادی با بررسی شرط</span>
            <MathFormula tex="\sum c_i = 0" className="font-bold text-slate-700 dark:text-slate-200" />
            <span>و تعامد جفتی</span>
            <MathFormula tex="\sum c_i d_i = 0" className="font-bold text-slate-700 dark:text-slate-200" />
          </p>
        </div>
        <div className="flex items-center gap-2">
          <BookRefLink label="بخش هفتم: مقایسه‌های گروهی" page={171} />
          <button
            type="button"
            onClick={addContrast}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-colors"
          >
            + افزودن مقایسه جدید
          </button>
        </div>
      </div>

      {/* کارت فرمول ریاضی کنتراست ارتوگونال + راهنمای دوزبانه */}
      <div className="bg-indigo-50/50 dark:bg-indigo-950/20 rounded-2xl border border-indigo-200/70 dark:border-indigo-900/50 p-3.5 sm:p-4 space-y-2">
        <div className="text-xs font-bold text-indigo-800 dark:text-indigo-300">
          📐 فرمول مجموع مربعات مقایسه گروهی (Orthogonal Contrast Sum of Squares):
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-indigo-100 dark:border-indigo-900/50 py-2 px-3 text-indigo-900 dark:text-indigo-200">
          <MathFormula tex="SS_C = \frac{(\sum c_i T_i)^2}{r \sum c_i^2},\; F_C = \frac{SS_C}{MS_E}" block className="text-sm sm:text-base" />
        </div>
        <FormulaSymbolChips
          symbols={[
            MATH_SYMBOLS.SS_contrast,
            MATH_SYMBOLS.c_i,
            MATH_SYMBOLS.d_i,
            MATH_SYMBOLS.T_i,
            MATH_SYMBOLS.r,
            MATH_SYMBOLS.MS_E,
            MATH_SYMBOLS.F,
          ]}
        />
      </div>

      {traits.length > 1 && (
        <div className="flex gap-2 flex-wrap">
          {traits.map(t => (
            <button
              key={t}
              onClick={() => setActiveTrait(t)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${
                activeTrait === t
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      )}

      {/* تعریف ضرایب کنتراست‌ها */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 space-y-4 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h4 className="font-bold text-slate-700 dark:text-slate-200 text-sm">ضرایب مقایسه‌های خطی (cᵢ)</h4>
          <button
            type="button"
            onClick={() => setContrasts(buildDefaultContrasts())}
            className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
          >
            🔄 بازنشانی به ضرایب استاندارد (شاهد و چندجمله‌ای)
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <th className="px-3 py-2 text-right font-bold">عنوان مقایسه</th>
                {treatments.map(tr => (
                  <th key={tr} className="px-2 py-2 text-center font-bold whitespace-nowrap">{tr}</th>
                ))}
                <th className="px-2 py-2 text-center font-bold">Σcᵢ</th>
                <th className="px-2 py-2 text-center font-bold">حذف</th>
              </tr>
            </thead>
            <tbody>
              {contrasts.map((c, idx) => {
                const sumC = treatments.reduce((acc, tr) => acc + (c.coeffs[tr] ?? 0), 0);
                const valid = Math.abs(sumC) < 1e-6;
                return (
                  <tr key={c.id} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="px-2 py-2 min-w-[180px]">
                      <input
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-800 dark:text-white"
                        value={c.name}
                        onChange={e => updateName(c.id, e.target.value)}
                      />
                    </td>
                    {treatments.map(tr => (
                      <td key={tr} className="px-1.5 py-2">
                        <input
                          type="number"
                          step="any"
                          value={c.coeffs[tr] ?? 0}
                          onChange={e => updateCoeff(c.id, tr, e.target.value)}
                          className="w-16 mx-auto block px-2 py-1 text-center font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </td>
                    ))}
                    <td className="px-2 py-2 text-center font-mono font-black">
                      <span className={valid ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                        {sumC} {valid ? '✓' : '✗'}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-center">
                      {contrasts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeContrast(c.id)}
                          className="text-red-500 hover:text-red-700 font-bold px-2 py-1"
                          title="حذف مقایسه"
                        >
                          ✕
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* جدول نتایج ANOVA کنتراست‌ها */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between flex-wrap gap-2">
          <span className="font-black text-slate-800 dark:text-white text-sm">جدول تجزیه واریانس مقایسه‌های گروهی — {activeTrait}</span>
          <span className="text-xs font-mono text-slate-500">MSE = {mse.toFixed(4)} | df خطا = {dfE} | r = {r}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-700 text-white text-xs">
                <th className="px-4 py-2.5 text-right font-bold">مقایسه (Contrast)</th>
                <th className="px-4 py-2.5 text-center font-bold">df</th>
                <th className="px-4 py-2.5 text-center font-bold">SS</th>
                <th className="px-4 py-2.5 text-center font-bold">MS</th>
                <th className="px-4 py-2.5 text-center font-bold">F محاسبه</th>
                <th className="px-4 py-2.5 text-center font-bold">معنی‌داری</th>
                <th className="px-4 py-2.5 text-center font-bold">p-value</th>
              </tr>
            </thead>
            <tbody>
              {computed.map((c, i) => (
                <tr key={i} className="border-b border-slate-100 dark:border-slate-800">
                  <td className="px-4 py-2.5 font-bold text-slate-800 dark:text-white">
                    {c.name}
                    {!c.isValid && (
                      <span className="mr-2 text-[10px] text-red-500 font-normal">(مجموع ضرایب باید صفر باشد)</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-center font-mono">{c.df}</td>
                  <td className="px-4 py-2.5 text-center font-mono">{c.isValid ? c.ss.toFixed(4) : '—'}</td>
                  <td className="px-4 py-2.5 text-center font-mono">{c.isValid ? c.ms.toFixed(4) : '—'}</td>
                  <td className="px-4 py-2.5 text-center font-mono font-bold">{c.isValid ? c.fCalc.toFixed(3) : '—'}</td>
                  <td className="px-4 py-2.5 text-center">
                    {c.isValid ? (
                      <span className={`px-2 py-0.5 rounded-full text-xs font-black ${SIG_BADGE[c.significance]}`}>
                        {c.significance}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-center font-mono text-xs text-slate-500">
                    {c.isValid ? (c.pValue < 0.0001 ? '<0.0001' : c.pValue.toFixed(4)) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* بررسی تعامد جفتی */}
      {orthogonalityPairs.length > 0 && (
        <div className="bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-2">
          <h4 className="font-bold text-slate-700 dark:text-slate-200 text-xs">بررسی شرط تعامد (Orthogonality Check — Σcᵢdᵢ = 0):</h4>
          <div className="flex flex-wrap gap-2">
            {orthogonalityPairs.map((p, idx) => (
              <span
                key={idx}
                className={`text-xs px-3 py-1 rounded-xl border font-bold ${
                  p.orthogonal
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                }`}
              >
                {p.a} ⊥ {p.b}: {p.orthogonal ? 'مستقل (متعامد ✓)' : `غیرمتعامد (Σ=${p.dot})`}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
