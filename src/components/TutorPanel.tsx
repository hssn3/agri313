import React from 'react';
import type { TutorReport, TutorBlock } from '../engine/tutor';
import { MathFormula, FormulaSymbolChips, MATH_SYMBOLS, type MathSymbolDef } from './MathFormula';

const KIND_STYLE: Record<string, { box: string; badge: string; label: string }> = {
  why:      { box: 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800', badge: 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-200', label: 'چرا' },
  model:    { box: 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700', badge: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200', label: 'مدل آماری' },
  formula:  { box: 'bg-indigo-50 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800', badge: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-200', label: 'محاسبه' },
  result:   { box: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700', badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-200', label: 'نتیجه' },
  interpret:{ box: 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800', badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-200', label: 'تفسیر' },
  warning:  { box: 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800', badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200', label: 'هشدار' },
  next:     { box: 'bg-violet-50 dark:bg-violet-950/30 border-violet-200 dark:border-violet-800', badge: 'bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-200', label: 'گام بعد' },
  text:     { box: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700', badge: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300', label: '' },
};

function getModelSymbols(modelExpr: string): MathSymbolDef[] {
  const keys: string[] = ['Y_model'];
  if (/μ/.test(modelExpr)) keys.push('mu');
  if (/τ/.test(modelExpr)) keys.push('tau');
  if (/β/.test(modelExpr)) keys.push('beta');
  if (/ρ/.test(modelExpr)) keys.push('rho');
  if (/κ/.test(modelExpr)) keys.push('kappa');
  if (/\bA_i\b/.test(modelExpr)) keys.push('A_fac');
  if (/\bB_j\b/.test(modelExpr)) keys.push('B_fac');
  if (/A×B/.test(modelExpr)) keys.push('AB_fac');
  if (/ρ×A/.test(modelExpr)) keys.push('rho_A');
  if (/ε/.test(modelExpr)) keys.push('eps');
  if (/δ/.test(modelExpr)) keys.push('delta');
  return keys.map(k => MATH_SYMBOLS[k]).filter(Boolean);
}

const Block: React.FC<{ block: TutorBlock }> = ({ block }) => {
  const st = KIND_STYLE[block.kind] ?? KIND_STYLE.text;

  if (block.kind === 'model') {
    // جدا کردن فرمول مدل از توضیح پرانتزی انتهای آن (در صورت وجود)
    const noteMatch = block.text.match(/\s+(\([^)]*[آ-ی][^)]*\))$/);
    const expr = noteMatch ? block.text.slice(0, noteMatch.index).trim() : block.text.trim();
    const tailNote = noteMatch ? noteMatch[1] : '';
    const symbols = getModelSymbols(expr);

    return (
      <div className={`rounded-xl border px-3.5 sm:px-4 py-3 ${st.box} space-y-2`}>
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-black ${st.badge}`}>{st.label}</span>
          {block.title && <span className="font-black text-slate-800 dark:text-white text-sm">{block.title}</span>}
          {tailNote && <span className="text-xs text-slate-500 dark:text-slate-400">{tailNote}</span>}
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2">
          <MathFormula tex={expr} block className="text-base sm:text-lg text-slate-900 dark:text-white" />
          <FormulaSymbolChips symbols={symbols} />
        </div>
      </div>
    );
  }

  if (block.kind === 'formula') {
    const isReg = block.text.includes('ŷ') || block.text.includes('R²');
    const symbols = isReg
      ? [MATH_SYMBOLS.y_hat, MATH_SYMBOLS.R2]
      : [MATH_SYMBOLS.F, MATH_SYMBOLS.MS_trt, MATH_SYMBOLS.MS_E];

    return (
      <div className={`rounded-xl border px-3.5 sm:px-4 py-3 ${st.box} space-y-2`}>
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-black ${st.badge}`}>{st.label}</span>
          {block.title && <span className="font-black text-slate-800 dark:text-white text-sm">{block.title}</span>}
        </div>
        <div className="bg-white/90 dark:bg-slate-900/90 rounded-xl border border-indigo-200/70 dark:border-indigo-900/70 px-3 py-2 overflow-x-auto">
          <div className="font-mono text-xs sm:text-[13px] font-bold text-indigo-900 dark:text-indigo-200 leading-relaxed whitespace-pre-wrap break-words" dir="ltr">
            {block.text}
          </div>
          <FormulaSymbolChips symbols={symbols} />
        </div>
      </div>
    );
  }

  return (
    <div className={`rounded-xl border px-4 py-3 ${st.box}`}>
      <div className="flex items-start gap-2">
        {st.label && (
          <span className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-black ${st.badge}`}>{st.label}</span>
        )}
        <div className="text-sm leading-7 text-slate-700 dark:text-slate-200 min-w-0">
          {block.title && <span className="font-black text-slate-800 dark:text-white ml-1">{block.title}: </span>}
          <span>{block.text}</span>
        </div>
      </div>
    </div>
  );
};

export const TutorPanel: React.FC<{ report: TutorReport }> = ({ report }) => {
  const download = () => {
    const blob = new Blob([report.plainText], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'گزارش-آموزشی.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-xl font-black text-slate-800 dark:text-white flex items-center gap-2">
            🎓 {report.title}
          </h3>
          <p className="text-sm text-slate-500 mt-1">{report.subtitle}</p>
        </div>
        <div className="flex gap-2 no-print">
          <button onClick={download}
            className="px-4 py-2 text-sm font-bold border border-slate-300 dark:border-slate-600 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
            ⬇️ دانلود Markdown
          </button>
          <button onClick={() => window.print()}
            className="px-4 py-2 text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors">
            🖨️ چاپ / PDF
          </button>
        </div>
      </div>

      {report.sections.map(section => (
        <section key={section.id} className="bg-slate-50/60 dark:bg-slate-900/40 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
          <h4 className="font-black text-slate-800 dark:text-white text-base">{section.title}</h4>
          {section.blocks.map((b, i) => <Block key={i} block={b} />)}
        </section>
      ))}

      <p className="text-xs text-slate-400 text-center">
        همهٔ محاسبات و متن این گزارش به‌صورت محلی و بدون هیچ سرویس بیرونی تولید شده است.
      </p>
    </div>
  );
};
