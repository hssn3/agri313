import React, { useState } from 'react';
import { DesignType, ExperimentalConfig } from '../types';
import { getSampleUrl } from '../services/analysisService';
import { getSampleData } from '../services/sampleData';
import { useBookRef, BookRefLink } from '../contexts/BookRefContext';

interface Props {
  designType: DesignType;
  onBack: () => void;
  onSubmit: (config: ExperimentalConfig) => void;
}

export const DataEntryForm: React.FC<Props> = ({ designType, onBack, onSubmit }) => {
  const { showBookRef } = useBookRef();
  const sample = getSampleData(designType);

  const [treatments, setTreatments] = useState(
    sample?.config.treatments ?? (designType === DesignType.LSD ? 4 : 3)
  );
  const [replications, setReplications] = useState(
    sample?.config.replications ?? 3
  );
  const [samplesPerUnit, setSamplesPerUnit] = useState(
    sample?.config.samplesPerUnit ?? 1
  );
  const [traitInput, setTraitInput] = useState('');
  const [traits, setTraits] = useState<string[]>(
    sample?.config.traits ?? ['Yield']
  );
  const [factorA, setFactorA] = useState(
    sample?.config.factors?.factorA ?? sample?.config.plots?.mainPlots ?? 2
  );
  const [factorB, setFactorB] = useState(
    sample?.config.factors?.factorB ?? sample?.config.plots?.subPlots ?? 3
  );
  const [labelA, setLabelA] = useState(
    sample?.config.factors?.labelA ?? sample?.config.plots?.labelMain ?? ''
  );
  const [labelB, setLabelB] = useState(
    sample?.config.factors?.labelB ?? sample?.config.plots?.labelSub ?? ''
  );
  const [facBaseDesign, setFacBaseDesign] = useState<'RCBD' | 'CRD'>(
    sample?.config.factors?.baseDesign ?? 'RCBD'
  );
  const [researchTitle, setResearchTitle] = useState(
    sample?.config.researchTitle ?? ''
  );
  const [researcherName, setResearcherName] = useState('');

  const addTrait = () => {
    const t = traitInput.trim();
    if (t && !traits.includes(t)) {
      setTraits([...traits, t]);
      setTraitInput('');
    }
  };

  const loadSampleDefaults = () => {
    if (!sample) return;
    setTreatments(sample.config.treatments);
    setReplications(sample.config.replications);
    setSamplesPerUnit(sample.config.samplesPerUnit ?? 1);
    setTraits(sample.config.traits);
    if (sample.config.factors) {
      setFactorA(sample.config.factors.factorA);
      setFactorB(sample.config.factors.factorB);
      setLabelA(sample.config.factors.labelA || '');
      setLabelB(sample.config.factors.labelB || '');
      setFacBaseDesign(sample.config.factors.baseDesign ?? 'RCBD');
    }
    if (sample.config.plots) {
      setFactorA(sample.config.plots.mainPlots);
      setFactorB(sample.config.plots.subPlots);
      setLabelA(sample.config.plots.labelMain || '');
      setLabelB(sample.config.plots.labelSub || '');
    }
    setResearchTitle(sample.config.researchTitle || '');
    if (showBookRef) {
      setResearcherName('دکتر سیدعلی پیغمبری');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalTraits = traits.length > 0 ? traits : ['Yield'];
    const effectiveTreatments =
      designType === DesignType.FACTORIAL || designType === DesignType.SPLIT_PLOT
        ? factorA * factorB
        : treatments;
    const cfg: ExperimentalConfig = {
      treatments: effectiveTreatments,
      replications: designType === DesignType.LSD ? treatments : replications,
      samplesPerUnit: !isFactorial && samplesPerUnit > 1 ? samplesPerUnit : undefined,
      traits: finalTraits,
      researchTitle,
      researcherName,
      factors: (designType === DesignType.FACTORIAL)
        ? { factorA, factorB, labelA: labelA || 'A', labelB: labelB || 'B', baseDesign: facBaseDesign } : undefined,
      plots: (designType === DesignType.SPLIT_PLOT)
        ? { mainPlots: factorA, subPlots: factorB, labelMain: labelA || 'Main', labelSub: labelB || 'Sub' } : undefined,
      bookReference: sample?.bookChapter,
    };
    onSubmit(cfg);
  };

  const isFactorial = designType === DesignType.FACTORIAL || designType === DesignType.SPLIT_PLOT;

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            ←
          </button>
          <div>
            <h2 className="text-2xl font-black text-slate-800 dark:text-white">تنظیمات اولیه طرح آزمایشی</h2>
            <p className="text-sm text-slate-500">
              {showBookRef
                ? 'پارامترهای آزمایش خود را وارد یا از تنظیمات مثال کتاب استفاده کنید'
                : 'پارامترهای آزمایش خود را وارد یا از الگوی استاندارد نمونه استفاده کنید'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {sample && (
            <BookRefLink label={sample.bookChapter} page={sample.bookPage} />
          )}
          {sample && (
            <button
              type="button"
              onClick={loadSampleDefaults}
              className="px-3.5 py-2 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 rounded-xl text-xs font-bold hover:bg-emerald-100 transition-colors shadow-sm flex items-center gap-1.5"
            >
              <span>{showBookRef ? '⚡ پیش‌فرض‌های کتاب' : '⚡ الگوی پیش‌فرض'}</span>
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* اطلاعات کلی تحقیق */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 space-y-4">
          <h3 className="font-bold text-slate-700 dark:text-slate-200 text-sm flex items-center gap-2">
            <span>📝</span>
            <span>مشخصات پژوهش (اختیاری)</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">عنوان تحقیق / آزمایش</label>
              <input className="input" value={researchTitle} onChange={e => setResearchTitle(e.target.value)} placeholder="مثال: اثر کود نیتروژن بر عملکرد گندم" />
            </div>
            <div>
              <label className="label">نام پژوهشگر یا استاد</label>
              <input className="input" value={researcherName} onChange={e => setResearcherName(e.target.value)} placeholder="نام و نام خانوادگی" />
            </div>
          </div>
        </div>

        {/* پارامترهای طرح */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 space-y-4">
          <h3 className="font-bold text-slate-700 dark:text-slate-200 text-sm flex items-center gap-2">
            <span>⚙️</span>
            <span>پارامترهای آماری طرح</span>
          </h3>

          {designType === DesignType.LSD && (
            <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-xl text-xs text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              ⚠️ در طرح مربع لاتین، تعداد تیمار = تعداد ردیف = تعداد ستون (ماتریس مربعی r × r)
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            {!isFactorial && (
              <div>
                <label className="label">تعداد تیمار (t)</label>
                <input type="number" className="input" min={designType === DesignType.LSD ? 3 : 2} max={20}
                  value={treatments} onChange={e => setTreatments(+e.target.value)} />
              </div>
            )}
            {isFactorial && (
              <>
                <div>
                  <label className="label">{designType === DesignType.SPLIT_PLOT ? 'سطوح کرت اصلی (A)' : 'سطوح فاکتور A'}</label>
                  <input type="number" className="input" min={2} max={10} value={factorA} onChange={e => setFactorA(+e.target.value)} />
                </div>
                <div>
                  <label className="label">{designType === DesignType.SPLIT_PLOT ? 'سطوح کرت فرعی (B)' : 'سطوح فاکتور B'}</label>
                  <input type="number" className="input" min={2} max={10} value={factorB} onChange={e => setFactorB(+e.target.value)} />
                </div>
                <div>
                  <label className="label">عنوان فاکتور A (اختیاری)</label>
                  <input className="input" value={labelA} onChange={e => setLabelA(e.target.value)} placeholder="مثال: کود نیتروژن" />
                </div>
                <div>
                  <label className="label">عنوان فاکتور B (اختیاری)</label>
                  <input className="input" value={labelB} onChange={e => setLabelB(e.target.value)} placeholder="مثال: آبیاری" />
                </div>
              </>
            )}
            {designType === DesignType.FACTORIAL && (
              <div>
                <label className="label">طرح پایه آزمایش فاکتوریل</label>
                <select
                  className="input"
                  value={facBaseDesign}
                  onChange={e => setFacBaseDesign(e.target.value as 'RCBD' | 'CRD')}
                >
                  <option value="RCBD">بلوک‌های کامل تصادفی (RCBD)</option>
                  <option value="CRD">کاملاً تصادفی (CRD)</option>
                </select>
              </div>
            )}
            {designType !== DesignType.LSD && (
              <div>
                <label className="label">تعداد تکرار یا بلوک (r)</label>
                <input type="number" className="input" min={2} max={20}
                  value={replications} onChange={e => setReplications(+e.target.value)} />
              </div>
            )}
            {!isFactorial && (
              <div>
                <label className="label">نمونه فرعی در هر واحد آزمایشی (s)</label>
                <input
                  type="number"
                  className="input"
                  min={1}
                  max={10}
                  value={samplesPerUnit}
                  onChange={e => setSamplesPerUnit(Math.max(1, Math.min(10, +e.target.value || 1)))}
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  {samplesPerUnit > 1
                    ? `تجزیه چندمشاهده‌ای (Subsampling) با ${samplesPerUnit} نمونه فرعی و تفکیک خطای نمونه‌برداری فعال می‌شود.`
                    : '۱ = طرح استاندارد تک‌مشاهده‌ای (برای نمونه‌برداری درون کرت، عدد ۲ یا بیشتر بزنید)'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* صفات مورد اندازه‌گیری */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 space-y-4">
          <h3 className="font-bold text-slate-700 dark:text-slate-200 text-sm flex items-center gap-2">
            <span>📊</span>
            <span>صفات مورد اندازه‌گیری (Traits)</span>
          </h3>
          <div className="flex gap-2">
            <input className="input flex-1" value={traitInput} onChange={e => setTraitInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTrait(); }}}
              placeholder="نام صفت را وارد کنید (مثال: Yield یا عملکرد)" />
            <button type="button" onClick={addTrait}
              className="px-4 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors text-sm">
              + افزودن صفت
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {traits.map((tr, i) => (
              <span key={i} className="flex items-center gap-1.5 px-3 py-1 bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-200 rounded-full text-xs font-bold">
                <span>{tr}</span>
                {traits.length > 1 && (
                  <button type="button" onClick={() => setTraits(traits.filter((_, j) => j !== i))}
                    className="text-blue-400 hover:text-red-500 ml-1 font-bold">×</button>
                )}
              </span>
            ))}
          </div>
          <p className="text-xs text-slate-400">به طور پیش‌فرض صفت Yield (عملکرد) تنظیم شده است</p>
        </div>

        {/* دکمه‌های اقدام */}
        <div className="flex items-center justify-between gap-4 pt-2">
          <a href={getSampleUrl(designType)} download
            className="flex items-center gap-2 px-4 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
            📥 دانلود نمونه اکسل
          </a>
          <button type="submit"
            className="px-8 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-black text-sm shadow-lg hover:scale-[1.02] transition-transform">
            تولید جدول داده و ورود مقادیر ←
          </button>
        </div>
      </form>
    </div>
  );
};
