import React, { useState, useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ScatterChart, Scatter, ComposedChart, Line, ResponsiveContainer, Cell,
} from 'recharts';
import { AnalysisResult, DataRow } from '../types';
import { parseNum } from '../engine/statsEngine';
import { BookRefLink } from '../contexts/BookRefContext';
import { MathFormula, FormulaSymbolChips, MATH_SYMBOLS } from './MathFormula';

interface Props {
  data?: DataRow[];
  result: AnalysisResult;
}

const COLORS = ['#2563eb','#16a34a','#9333ea','#ea580c','#0891b2','#dc2626','#65a30d','#d97706'];

const SIG_BADGE: Record<string, string> = {
  '**': 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200',
  '*':  'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-200',
  'ns': 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

export const Visualizations: React.FC<Props> = ({ data = [], result }) => {
  const { postHocResults, correlationMatrix, regressionResults, polynomialResponses, interactionSlices } = result;
  const traits = Object.keys(postHocResults);
  const [activeTrait, setActiveTrait] = useState(traits[0] || '');
  const currentTrait = traits.includes(activeTrait) ? activeTrait : (traits[0] || '');

  const ph = postHocResults[currentTrait];
  const slices = interactionSlices?.[currentTrait] ?? [];

  const barData = ph?.groups.map(g => ({
    name: g.name,
    mean: g.mean,
    letter: g.letter.toUpperCase(),
  })) || [];

  // داده‌های نمودار پراکنش و منحنی پاسخ درجه دوم برای اولین جفت صفت
  const firstReg = regressionResults?.[0];
  const firstQuad = polynomialResponses?.[0];
  const scatterAndCurve = useMemo(() => {
    if (!firstReg || !data.length) return { points: [], curve: [] };
    const pts: { x: number; y: number }[] = [];
    data.forEach(d => {
      const x = parseNum(d.values[firstReg.independentTrait]);
      const y = parseNum(d.values[firstReg.dependentTrait]);
      if (!isNaN(x) && !isNaN(y)) pts.push({ x, y });
    });
    if (pts.length < 2) return { points: [], curve: [] };
    const xs = pts.map(p => p.x);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const steps = 20;
    const curve: { x: number; linear: number; quad?: number }[] = [];
    for (let i = 0; i <= steps; i++) {
      const x = minX + ((maxX - minX) * i) / steps;
      const linear = firstReg.intercept + firstReg.slope * x;
      const quad = firstQuad ? firstQuad.a + firstQuad.b * x + firstQuad.c * x * x : undefined;
      curve.push({
        x: Math.round(x * 1000) / 1000,
        linear: Math.round(linear * 1000) / 1000,
        quad: quad !== undefined ? Math.round(quad * 1000) / 1000 : undefined,
      });
    }
    return { points: pts, curve };
  }, [data, firstReg, firstQuad]);

  const CustomBarLabel = (props: any) => {
    const { x, y, width, index } = props;
    return (
      <text x={x + width / 2} y={y - 6} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#6366f1">
        {barData[index]?.letter}
      </text>
    );
  };

  const CustomTooltipBar = ({ active, payload }: any) => {
    if (active && payload?.length) {
      const d = payload[0].payload;
      return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3 shadow-lg text-sm">
          <p className="font-black text-slate-800 dark:text-white">{d.name}</p>
          <p className="text-blue-600 font-mono">میانگین: {d.mean.toFixed(4)}</p>
          <p className="text-indigo-600">گروه: {d.letter}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-xl font-black text-slate-800 dark:text-white">📈 نمودارها، برش اثرات و منحنی پاسخ</h3>
        <BookRefLink label="بخش نهم: منحنی‌های پاسخ و رگرسیون" page={265} />
      </div>

      {/* انتخاب صفت */}
      {traits.length > 1 && (
        <div className="flex gap-2 flex-wrap">
          {traits.map(t => (
            <button key={t} onClick={() => setActiveTrait(t)}
              className={`px-4 py-1.5 rounded-full text-sm font-bold transition-colors ${currentTrait === t ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>
              {t}
            </button>
          ))}
        </div>
      )}

      {/* نمودار میله‌ای مقایسه میانگین‌ها */}
      {ph && ph.groups.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
          <h4 className="font-bold text-slate-700 dark:text-slate-200 mb-4 text-sm">میانگین تیمارها و گروه‌بندی حروفی — {currentTrait}</h4>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={barData} margin={{ top: 30, right: 20, left: 10, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fontWeight: 'bold' }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip content={<CustomTooltipBar />} />
              <Bar dataKey="mean" radius={[6, 6, 0, 0]} label={<CustomBarLabel />}>
                {barData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* برش اثرات متقابل (Interaction Slices) برای طرح‌های فاکتوریل و کرت‌های خردشده */}
      {slices.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h4 className="font-black text-slate-800 dark:text-white text-sm">
                🔪 برش اثرات ساده (Simple Effects / Interaction Slice) — {currentTrait}
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                بررسی معنی‌داری اثر عامل دوم در هر سطح از عامل اول (مناسب هنگام معنی‌دار شدن اثر متقابل A×B)
              </p>
            </div>
            <BookRefLink label="بخش ۸-۸: تجزیه اضافی و برش اثر متقابل" page={223} />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-700 text-white">
                  <th className="px-3 py-2 text-right font-bold">سطح برش</th>
                  <th className="px-3 py-2 text-center font-bold">df</th>
                  <th className="px-3 py-2 text-center font-bold">SS</th>
                  <th className="px-3 py-2 text-center font-bold">MS</th>
                  <th className="px-3 py-2 text-center font-bold">F محاسبه</th>
                  <th className="px-3 py-2 text-center font-bold">p-value</th>
                  <th className="px-3 py-2 text-center font-bold">معنی‌داری</th>
                </tr>
              </thead>
              <tbody>
                {slices.map((sl, idx) => (
                  <tr key={idx} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="px-3 py-2 font-bold text-slate-800 dark:text-white">{sl.factorLevel}</td>
                    <td className="px-3 py-2 text-center font-mono">{sl.df}</td>
                    <td className="px-3 py-2 text-center font-mono">{sl.ss.toFixed(4)}</td>
                    <td className="px-3 py-2 text-center font-mono">{sl.ms.toFixed(4)}</td>
                    <td className="px-3 py-2 text-center font-mono font-bold">{sl.fCalc.toFixed(3)}</td>
                    <td className="px-3 py-2 text-center font-mono text-slate-500">
                      {sl.pValue < 0.0001 ? '<0.0001' : sl.pValue.toFixed(4)}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <span className={`px-2 py-0.5 rounded-full font-black ${SIG_BADGE[sl.significance]}`}>
                        {sl.significance}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ماتریس همبستگی بصری */}
      {correlationMatrix && correlationMatrix.traits.length > 1 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
          <h4 className="font-bold text-slate-700 dark:text-slate-200 mb-4 text-sm">ماتریس همبستگی پیرسون</h4>
          <div className="overflow-x-auto">
            <table className="text-sm border-collapse mx-auto">
              <thead>
                <tr>
                  <th className="p-2"></th>
                  {correlationMatrix.traits.map(t => (
                    <th key={t} className="p-2 text-xs font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">{t}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {correlationMatrix.traits.map(t1 => (
                  <tr key={t1}>
                    <td className="p-2 text-xs font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">{t1}</td>
                    {correlationMatrix.traits.map(t2 => {
                      const cell = correlationMatrix.matrix[t1]?.[t2];
                      const r = cell?.r ?? 0;
                      const sig = cell?.significance ?? 'ns';
                      const intensity = Math.abs(r);
                      const bg = t1 === t2 ? '#e2e8f0'
                        : r > 0 ? `rgba(37,99,235,${intensity * 0.7})`
                        : `rgba(220,38,38,${intensity * 0.7})`;
                      const textColor = intensity > 0.4 ? 'white' : 'inherit';
                      return (
                        <td key={t2} style={{ backgroundColor: bg, color: textColor }}
                          className="p-2 text-center font-mono text-xs rounded min-w-[70px] border border-white dark:border-slate-900">
                          {t1 === t2 ? '1.0000' : r.toFixed(4)}
                          {sig !== 'ns' && <sup className="font-black">{sig}</sup>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-400 mt-2 text-center">آبی = همبستگی مثبت | قرمز = همبستگی منفی | ** p&lt;0.01 | * p&lt;0.05</p>
        </div>
      )}

      {/* نمودار پراکنش و منحنی پاسخ خطی و درجه دوم */}
      {firstReg && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-4">
          <div className="flex items-start justify-between flex-wrap gap-2">
            <div className="space-y-1.5 min-w-0 flex-1">
              <h4 className="font-black text-slate-800 dark:text-white text-sm">
                📉 رگرسیون خطی و منحنی پاسخ درجه دوم ({firstReg.independentTrait} ← {firstReg.dependentTrait})
              </h4>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 flex-wrap text-xs">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200 overflow-x-auto max-w-full">
                  <strong className="shrink-0">مدل خطی (Linear):</strong>
                  <MathFormula tex={firstReg.equation} />
                  <span className="text-slate-400">|</span>
                  <MathFormula tex={`R^2 = ${firstReg.rSquare.toFixed(4)}`} />
                </span>
                {firstQuad && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 overflow-x-auto max-w-full">
                    <strong className="shrink-0">منحنی درجه دوم (Quadratic):</strong>
                    <MathFormula tex={firstQuad.equation} />
                    <span className="text-slate-400">|</span>
                    <MathFormula tex={`R^2 = ${firstQuad.rSquare.toFixed(4)}`} />
                    {firstQuad.optimalX !== undefined && (
                      <>
                        <span className="text-slate-400">|</span>
                        <span className="font-bold">نقطه بهینه (Opt X) = <span className="font-mono">{firstQuad.optimalX.toFixed(3)}</span></span>
                      </>
                    )}
                  </span>
                )}
              </div>
              <FormulaSymbolChips symbols={[MATH_SYMBOLS.y_hat, MATH_SYMBOLS.R2, MATH_SYMBOLS.r_corr]} />
            </div>
            <BookRefLink label="بخش نهم: منحنی پاسخ درجه دوم" page={266} />
          </div>

          {scatterAndCurve.points.length >= 2 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="border border-slate-100 dark:border-slate-800 rounded-xl p-3">
                <p className="text-xs font-bold text-slate-500 mb-2">پراکنش مشاهدات واقعی (Scatter)</p>
                <ResponsiveContainer width="100%" height={260}>
                  <ScatterChart margin={{ top: 10, right: 15, left: 0, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis type="number" dataKey="x" name={firstReg.independentTrait} tick={{ fontSize: 11 }} />
                    <YAxis type="number" dataKey="y" name={firstReg.dependentTrait} tick={{ fontSize: 11 }} />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                    <Scatter name="مشاهدات" data={scatterAndCurve.points} fill="#2563eb" />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>

              <div className="border border-slate-100 dark:border-slate-800 rounded-xl p-3">
                <p className="text-xs font-bold text-slate-500 mb-2">منحنی برازش خطی (آبی) و درجه دوم (سبز)</p>
                <ResponsiveContainer width="100%" height={260}>
                  <ComposedChart data={scatterAndCurve.curve} margin={{ top: 10, right: 15, left: 0, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="x" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="linear" name="مدل خطی" stroke="#2563eb" strokeWidth={2} dot={false} />
                    {firstQuad && (
                      <Line type="monotone" dataKey="quad" name="منحنی درجه دوم" stroke="#16a34a" strokeWidth={2.5} dot={false} />
                    )}
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
