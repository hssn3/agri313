import React, { useState, useRef, useCallback } from 'react';
import { DataRow, ExperimentalConfig, DesignType } from '../types';
import { parseCSV } from '../services/analysisService';
import { parseNum } from '../engine/statsEngine';
import { getSampleData, getSampleDatasetsForDesign, type SampleDataset } from '../services/sampleData';
import { useBookRef, BookRefLink } from '../contexts/BookRefContext';

interface Props {
  designType: DesignType;
  config: ExperimentalConfig;
  onBack: () => void;
  onConfigChange?: (config: ExperimentalConfig) => void;
  onStartAnalysis: (data: DataRow[]) => void | Promise<void>;
}

function parseCsvClient(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = '', inQuotes = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') { if (src[i + 1] === '"') { field += '"'; i++; } else inQuotes = false; }
      else field += ch;
      continue;
    }
    if (ch === '"') { inQuotes = true; continue; }
    if (ch === ',') { row.push(field); field = ''; continue; }
    if (ch === '\r') continue;
    if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; continue; }
    field += ch;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim() !== ''));
}

function rowsFromCsv(text: string, config: ExperimentalConfig): DataRow[] {
  const table = parseCsvClient(text);
  if (table.length < 2) throw new Error('فایل CSV خالی است');
  const headers = table[0].map(h => h.trim());
  const lower = headers.map(h => h.toLowerCase());
  const idx = (k: string) => lower.indexOf(k);
  const at = (cols: string[], k: string) => (idx(k) >= 0 ? (cols[idx(k)] ?? '').trim() : '');
  const normalizeDigits = (s: string) => s
    .replace(/[۰-۹]/g, ch => String(ch.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, ch => String(ch.charCodeAt(0) - 0x0660))
    .replace(/٫/g, '.');
  const num = (cols: string[], k: string) => { const v = parseInt(normalizeDigits(at(cols, k)), 10); return isNaN(v) ? undefined : v; };

  return table.slice(1).map((cols, i) => {
    const values: Record<string, string> = {};
    config.traits.forEach(t => {
      const k = lower.indexOf(t.toLowerCase());
      values[t] = k >= 0 ? normalizeDigits((cols[k] ?? '').trim()) : '';
    });
    return {
      id: `csv_${i}`,
      rep: num(cols, 'rep') ?? 1,
      treatment: at(cols, 'treatment') || `T${i + 1}`,
      sample: num(cols, 'sample') ?? num(cols, 'obs') ?? num(cols, 'subsample'),
      row: num(cols, 'row'),
      col: num(cols, 'col'),
      factorA: num(cols, 'factora'),
      factorB: num(cols, 'factorb'),
      values,
    };
  });
}

function generateRows(designType: DesignType, config: ExperimentalConfig): DataRow[] {
  const rows: DataRow[] = [];
  const emptyVals = () => Object.fromEntries(config.traits.map(t => [t, '']));
  const sCount = Math.max(1, config.samplesPerUnit ?? 1);
  let idx = 0;

  if (designType === DesignType.CRD) {
    for (let r = 1; r <= config.replications; r++)
      for (let t = 1; t <= config.treatments; t++)
        for (let s = 1; s <= sCount; s++)
          rows.push({
            id: `r${++idx}`,
            rep: r,
            treatment: `T${t}`,
            sample: sCount > 1 ? s : undefined,
            values: emptyVals(),
          });
  } else if (designType === DesignType.RCBD) {
    for (let r = 1; r <= config.replications; r++)
      for (let t = 1; t <= config.treatments; t++)
        for (let s = 1; s <= sCount; s++)
          rows.push({
            id: `r${++idx}`,
            rep: r,
            treatment: `T${t}`,
            sample: sCount > 1 ? s : undefined,
            values: emptyVals(),
          });
  } else if (designType === DesignType.LSD) {
    const n = config.treatments;
    for (let row = 1; row <= n; row++)
      for (let col = 1; col <= n; col++) {
        const tIdx = ((row + col - 2) % n);
        const letter = String.fromCharCode(65 + tIdx);
        for (let s = 1; s <= sCount; s++)
          rows.push({
            id: `r${++idx}`,
            rep: row,
            treatment: letter,
            row,
            col,
            sample: sCount > 1 ? s : undefined,
            values: emptyVals(),
          });
      }
  } else if (designType === DesignType.FACTORIAL) {
    const a = config.factors?.factorA ?? 2, b = config.factors?.factorB ?? 2;
    for (let r = 1; r <= config.replications; r++)
      for (let fa = 1; fa <= a; fa++)
        for (let fb = 1; fb <= b; fb++) {
          const lA = config.factors?.labelA || 'A', lB = config.factors?.labelB || 'B';
          rows.push({ id: `r${++idx}`, rep: r, treatment: `${lA}${fa}${lB}${fb}`, factorA: fa, factorB: fb, values: emptyVals() });
        }
  } else if (designType === DesignType.SPLIT_PLOT) {
    const a = config.plots?.mainPlots ?? 2, b = config.plots?.subPlots ?? 2;
    for (let r = 1; r <= config.replications; r++)
      for (let fa = 1; fa <= a; fa++)
        for (let fb = 1; fb <= b; fb++) {
          const lA = config.plots?.labelMain || 'M', lB = config.plots?.labelSub || 'S';
          rows.push({ id: `r${++idx}`, rep: r, treatment: `${lA}${fa}${lB}${fb}`, factorA: fa, factorB: fb, mainPlot: fa, subPlot: fb, values: emptyVals() });
        }
  }
  return rows;
}

export const DataTable: React.FC<Props> = ({ designType, config, onBack, onConfigChange, onStartAnalysis }) => {
  const { showBookRef } = useBookRef();
  const [rows, setRows] = useState<DataRow[]>(() => generateRows(designType, config));
  const [importing, setImporting] = useState(false);
  const [starting, setStarting] = useState(false);
  const [importError, setImportError] = useState('');
  const [validationWarning, setValidationWarning] = useState<{
    type: 'empty' | 'partial';
    message: string;
  } | null>(null);
  const [loadedSample, setLoadedSample] = useState<SampleDataset | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const availableSamples = getSampleDatasetsForDesign(designType);

  const loadSampleDataset = (sample: SampleDataset | null) => {
    if (!sample) return;
    const sampleTraitKeys = Object.keys(sample.data[0]?.values ?? {});
    const primarySampleKey = sampleTraitKeys[0] || 'Yield';
    const mappedRows: DataRow[] = sample.data.map((r, rowIdx) => {
      const baseNum = parseFloat(r.values[primarySampleKey] ?? '10') || 10;
      const values = Object.fromEntries(
        config.traits.map((t, tIdx) => {
          if (r.values[t] !== undefined) return [t, r.values[t]];
          const byIndexKey = sampleTraitKeys[tIdx];
          if (byIndexKey && r.values[byIndexKey] !== undefined) {
            return [t, r.values[byIndexKey]];
          }
          const factor = 1 + tIdx * 0.35 + ((rowIdx % 3) - 1) * 0.04;
          return [t, (Math.round(baseNum * factor * 100) / 100).toString()];
        })
      );
      return { ...r, values };
    });
    onConfigChange?.({ ...sample.config, traits: config.traits });
    setRows(mappedRows);
    setLoadedSample(sample);
    setValidationWarning(null);
  };

  const updateCell = useCallback((id: string, trait: string, val: string) => {
    setRows(prev => prev.map(r => r.id === id ? { ...r, values: { ...r.values, [trait]: val } } : r));
    setValidationWarning(null);
  }, []);

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true); setImportError('');
    try {
      if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        setImportError('فایل Excel مستقیماً قابل import نیست؛ در اکسل «Save as → CSV UTF-8» را انتخاب کنید یا داده را در جدول زیر وارد کنید.');
        return;
      }
      const text = await file.text();
      let imported: DataRow[];
      try {
        const result = await parseCSV(text, config.traits);
        imported = result.rows.map((r: any, i: number) => ({
          ...r,
          id: `imported_${i}`,
          values: Object.fromEntries(config.traits.map(t => [t, r.values?.[t] ?? r.values?.[t.toLowerCase()] ?? ''])),
        }));
      } catch {
        imported = rowsFromCsv(text, config);
      }
      if (!imported.length) throw new Error('هیچ ردیفی خوانده نشد');
      setRows(imported);
      setLoadedSample(null);
    } catch (err: any) {
      setImportError('خطا در خواندن فایل: ' + (err?.message ?? 'نامشخص'));
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const proceedAnalysis = async () => {
    if (starting) return;
    setValidationWarning(null);
    setStarting(true);
    try {
      await onStartAnalysis(rows);
    } catch (err: any) {
      setImportError('خطا در شروع تحلیل: ' + (err?.message || 'لطفاً دوباره تلاش کنید.'));
    } finally {
      setStarting(false);
    }
  };

  const handleAnalysis = () => {
    if (starting) return;
    const totalValid = config.traits.reduce(
      (acc, t) => acc + rows.filter(r => !isNaN(parseNum(r.values[t]))).length,
      0
    );
    if (totalValid < 3) {
      setValidationWarning({
        type: 'empty',
        message: 'هنوز داده‌های عددی کافی در جدول وارد نشده است. مقادیر را در سلول‌ها وارد کنید یا با یک لمس از «تولید داده نمونه» استفاده نمایید.',
      });
      return;
    }

    const isSub = (config.samplesPerUnit ?? 1) > 1 || rows.some(r => r.sample != null && r.sample > 1);
    const supportsSingleMissing =
      !isSub && (
        designType === DesignType.RCBD ||
        designType === DesignType.LSD ||
        designType === DesignType.SPLIT_PLOT
      );
    const excessMissing = config.traits.some(t => {
      const missingCount = rows.filter(r => isNaN(parseNum(r.values[t]))).length;
      return missingCount > (supportsSingleMissing ? 1 : 0);
    });
    if (excessMissing) {
      setValidationWarning({
        type: 'partial',
        message: 'برخی سلول‌ها خالی یا غیرعددی هستند. می‌توانید آن‌ها را تکمیل کنید یا تحلیل را با همین داده‌ها ادامه دهید.',
      });
      return;
    }
    void proceedAnalysis();
  };

  const showLSD = designType === DesignType.LSD;
  const showFactors = designType === DesignType.FACTORIAL || designType === DesignType.SPLIT_PLOT;
  const showSamples = (config.samplesPerUnit ?? 1) > 1 || rows.some(r => r.sample != null);

  return (
    <div className="animate-fade-in space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">←</button>
          <div>
            <h2 className="text-2xl font-black text-slate-800 dark:text-white">ورود داده‌ها</h2>
            <p className="text-sm text-slate-500">{rows.length} مشاهده | {config.traits.length} صفت</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <input ref={fileRef} type="file" accept=".csv,.txt" className="hidden" onChange={handleFileImport} />
          <button onClick={() => fileRef.current?.click()}
            className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-xl text-sm font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-1">
            {importing ? '⏳' : '📂'} Import CSV
          </button>
          {availableSamples.length <= 1 ? (
            <button onClick={() => loadSampleDataset(getSampleData(designType))}
              className="px-4 py-2 border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 rounded-xl text-sm font-bold hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors flex items-center gap-1">
              🎲 تولید داده نمونه
            </button>
          ) : (
            availableSamples.map((s) => (
              <button
                key={s.id}
                onClick={() => loadSampleDataset(s)}
                className="px-3.5 py-2 border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 rounded-xl text-xs font-bold hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors flex items-center gap-1"
              >
                <span>🎲</span>
                <span>{s.cleanTitle}</span>
              </button>
            ))
          )}
          <button
            type="button"
            onClick={handleAnalysis}
            disabled={starting}
            className="w-full sm:w-auto px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl font-black shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-transform disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2">
            {starting ? <><span className="animate-spin">⏳</span> در حال شروع تحلیل...</> : <>شروع تحلیل ▶</>}
          </button>
        </div>
      </div>

      {validationWarning && (
        <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-2xl text-sm text-amber-900 dark:text-amber-200 space-y-2.5 animate-fade-in">
          <div className="flex items-start gap-2">
            <span className="text-lg leading-none">⚠️</span>
            <p className="font-bold leading-relaxed text-xs sm:text-sm">{validationWarning.message}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {validationWarning.type === 'empty' ? (
              <button
                type="button"
                onClick={() => loadSampleDataset(getSampleData(designType))}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-sm transition-colors"
              >
                🎲 پر کردن خودکار با داده نمونه
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void proceedAnalysis()}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-sm transition-colors"
              >
                ادامه و اجرای تحلیل ▶
              </button>
            )}
            <button
              type="button"
              onClick={() => setValidationWarning(null)}
              className="px-3 py-2 rounded-xl border border-amber-300 dark:border-amber-700 text-xs font-bold hover:bg-amber-100/60 dark:hover:bg-amber-900/40 transition-colors"
            >
              برگشت به جدول
            </button>
          </div>
        </div>
      )}

      {importError && (
        <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-700 dark:text-red-300">
          ⚠️ {importError}
        </div>
      )}

      {loadedSample && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl text-sm text-emerald-700 dark:text-emerald-300 flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-2">
            <span className="text-lg">✅</span>
            <div>
              <p className="font-bold">{showBookRef ? loadedSample.title : loadedSample.cleanTitle}</p>
              <p className="text-xs mt-0.5">{showBookRef ? loadedSample.description : loadedSample.cleanDescription}</p>
              {showBookRef && (
                <div className="mt-1.5">
                  <BookRefLink label={loadedSample.source} page={loadedSample.bookPage} />
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLoadedSample(null)}
            className="text-xs opacity-60 hover:opacity-100 px-2 py-1"
          >
            ✕
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-slate-800 dark:bg-slate-900 text-white">
              <th className="px-3 py-2 text-right font-bold whitespace-nowrap">تکرار</th>
              {showLSD && <><th className="px-3 py-2 text-right font-bold">ردیف</th><th className="px-3 py-2 text-right font-bold">ستون</th></>}
              {showFactors && <><th className="px-3 py-2 text-right font-bold">فاکتور A</th><th className="px-3 py-2 text-right font-bold">فاکتور B</th></>}
              <th className="px-3 py-2 text-right font-bold whitespace-nowrap">تیمار</th>
              {showSamples && <th className="px-3 py-2 text-center font-bold whitespace-nowrap">نمونه فرعی (k)</th>}
              {config.traits.map(t => (
                <th key={t} className="px-3 py-2 text-center font-bold whitespace-nowrap min-w-[100px]">{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={row.id} className={`border-b border-slate-100 dark:border-slate-800 ${i % 2 === 0 ? 'bg-white dark:bg-slate-900' : 'bg-slate-50 dark:bg-slate-800/50'}`}>
                <td className="px-3 py-1 text-center font-mono text-slate-500">{row.rep}</td>
                {showLSD && <><td className="px-3 py-1 text-center font-mono text-slate-500">{row.row}</td><td className="px-3 py-1 text-center font-mono text-slate-500">{row.col}</td></>}
                {showFactors && <><td className="px-3 py-1 text-center font-mono text-slate-500">{row.factorA}</td><td className="px-3 py-1 text-center font-mono text-slate-500">{row.factorB}</td></>}
                <td className="px-3 py-1 font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">{row.treatment}</td>
                {showSamples && <td className="px-3 py-1 text-center font-mono text-indigo-600 dark:text-indigo-400">{row.sample ?? 1}</td>}
                {config.traits.map(trait => (
                  <td key={trait} className="px-1 py-1">
                    <input
                      type="text"
                      inputMode="decimal"
                      dir="ltr"
                      value={row.values[trait]}
                      onChange={e => updateCell(row.id, trait, e.target.value)}
                      placeholder={!showSamples && (designType === DesignType.RCBD || designType === DesignType.LSD || designType === DesignType.SPLIT_PLOT) ? 'عدد یا خالی' : 'عدد'}
                      className="w-full px-2 py-1 text-center font-mono text-slate-800 dark:text-white bg-transparent border border-transparent hover:border-blue-300 dark:hover:border-blue-700 focus:border-blue-500 dark:focus:border-blue-400 rounded-lg outline-none transition-colors"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
        <p className="text-xs text-slate-400 text-center sm:text-right">
          برای ناوبری بین سلول‌ها از کلید Tab استفاده کنید — در طرح‌های RCBD، مربع لاتین و کرت‌های خردشده، خالی گذاشتن ۱ سلول به‌صورت خودکار با فرمول یتس برآورد می‌شود.
        </p>
        <button
          type="button"
          onClick={handleAnalysis}
          disabled={starting}
          className="w-full sm:w-auto shrink-0 px-6 py-3 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl font-black shadow-lg active:scale-[0.98] transition-transform disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {starting ? <><span className="animate-spin">⏳</span> در حال شروع تحلیل...</> : <>شروع تحلیل ▶</>}
        </button>
      </div>
    </div>
  );
};
