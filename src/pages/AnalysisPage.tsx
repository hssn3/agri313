import React, { useState, useCallback, useEffect, useRef } from 'react';
import { DataRow, ExperimentalConfig, DesignType, ComparisonMethod, AnalysisResult } from '../types';
import { runLocalAnalysis } from '../services/localEngine';
import { StatsEngine } from '../engine/statsEngine';
import { DescriptiveStats } from '../components/DescriptiveStats';
import { AnovaTable } from '../components/AnovaTable';
import { MeanComparisonTable } from '../components/MeanComparisonTable';
import { ContrastsPanel } from '../components/ContrastsPanel';
import { Visualizations } from '../components/Visualizations';
import { FinalReport } from '../components/FinalReport';
import { TutorPanel } from '../components/TutorPanel';
import { SoftwareCodePanel } from '../components/SoftwareCodePanel';
import { buildTutorReport } from '../engine/tutor';
import { useBookRef } from '../contexts/BookRefContext';

interface Props {
  data: DataRow[];
  config: ExperimentalConfig;
  designType: DesignType;
  onBack: () => void;
  onAnalysisDone?: (result: AnalysisResult, data: DataRow[]) => void;
  onRequireAuth?: (message: string) => void;
  onUserUpdated?: (user: any) => void;
}

type Tab = 'descriptive' | 'anova' | 'comparison' | 'contrasts' | 'software' | 'charts' | 'tutor' | 'report';

const TABS: { id: Tab; label: string; emoji: string }[] = [
  { id: 'descriptive', label: 'آمار توصیفی', emoji: '📋' },
  { id: 'anova', label: 'تجزیه واریانس', emoji: '📊' },
  { id: 'comparison', label: 'مقایسه میانگین', emoji: '🏆' },
  { id: 'contrasts', label: 'مقایسه‌های ارتوگونال', emoji: '⚖️' },
  { id: 'software', label: 'کدهای نرم‌افزار (SAS / R)', emoji: '💻' },
  { id: 'charts', label: 'نمودارها و منحنی پاسخ', emoji: '📈' },
  { id: 'tutor', label: 'آموزش و تفسیر', emoji: '🎓' },
  { id: 'report', label: 'گزارش نهایی', emoji: '📄' },
];

const METHOD_LABELS: Record<ComparisonMethod, string> = {
  DUNCAN: 'دانکن (Duncan)',
  TUKEY: 'توکی (Tukey HSD)',
  LSD: 'حداقل اختلاف (LSD)',
  DUNNETT: 'دانت (Dunnett)',
  SNK: 'SNK',
};

export const AnalysisPage: React.FC<Props> = ({
  data,
  config,
  designType,
  onBack,
  onAnalysisDone,
  onRequireAuth,
  onUserUpdated,
}) => {
  const { showBookRef } = useBookRef();
  const resultsRef = useRef<HTMLDivElement>(null);
  const [currentData, setCurrentData] = useState(data);
  const [method, setMethod] = useState<ComparisonMethod>('DUNCAN');
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(() => {
    try {
      if (data && data.length >= 3) {
        return runLocalAnalysis({ data, traits: config.traits, designType, config, method: 'DUNCAN' });
      }
    } catch {
      // wait for manual run
    }
    return null;
  });
  const [running, setRunning] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>(result ? 'anova' : 'descriptive');

  useEffect(() => {
    setCurrentData(data);
  }, [data]);

  const descriptiveStats = React.useMemo(
    () => StatsEngine.calculateStats(currentData, config.traits),
    [currentData, config.traits],
  );
  const liveBartlett = React.useMemo(
    () => StatsEngine.bartlettTest(currentData, config.traits, designType, config),
    [currentData, config, designType],
  );
  const tutorReport = React.useMemo(
    () => (result ? buildTutorReport({ designType, config, result, method, showBookRef }) : null),
    [result, designType, config, method, showBookRef],
  );

  const handleTransform = useCallback((trait: string, type: 'log' | 'sqrt' | 'arcsin' | 'reciprocal') => {
    const newData = StatsEngine.transformData(currentData, trait, type);
    setCurrentData(newData);
    setResult(null);
    setAnalysisError(null);
    setStatusMessage('تبدیل داده انجام شد. برای محاسبه مجدد روی «اجرای تحلیل کامل» بزنید.');
  }, [currentData]);

  const handleRunAnalysis = () => {
    if (running) return;
    setRunning(true);
    setAnalysisError(null);
    setStatusMessage(null);
    // یک فریم فرصت بده تا حالت «در حال محاسبه» در موبایل هم به‌وضوح نمایش داده شود
    window.setTimeout(() => {
      try {
        const r = runLocalAnalysis({ data: currentData, traits: config.traits, designType, config, method });
        const hasAnova = Object.keys(r.anovaResults || {}).length > 0;
        if (!hasAnova) {
          setResult(null);
          setAnalysisError('مقادیر عددی معتبر و کافی برای تجزیه واریانس یافت نشد. لطفاً به جدول داده برگردید و اعداد را کامل وارد کنید.');
          setActiveTab('descriptive');
        } else {
          setResult(r);
          setActiveTab('anova');
          onAnalysisDone?.(r, currentData);
          const timeStr = new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          setStatusMessage(`تحلیل کامل با آزمون ${METHOD_LABELS[method]} با موفقیت اجرا شد (${timeStr}).`);
          window.setTimeout(() => {
            resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 60);
        }
      } catch (err: any) {
        setAnalysisError('خطا در محاسبات آماری: ' + (err?.message || 'داده‌های ورودی را بررسی کنید.'));
      } finally {
        setRunning(false);
      }
    }, 30);
  };

  const handleMethodChange = (newMethod: ComparisonMethod) => {
    setMethod(newMethod);
    if (!result) return;
    setAnalysisError(null);
    try {
      const r = runLocalAnalysis({ data: currentData, traits: config.traits, designType, config, method: newMethod });
      setResult(r);
      setStatusMessage(`روش مقایسه میانگین به «${METHOD_LABELS[newMethod]}» تغییر یافت.`);
    } catch (err: any) {
      setAnalysisError('خطا در تغییر آزمون مقایسه میانگین: ' + (err?.message || 'نامشخص'));
    }
  };

  const handleResetData = () => {
    setCurrentData(data);
    setResult(null);
    setAnalysisError(null);
    setStatusMessage('داده‌ها به حالت اولیه بازنشانی شد. روی «اجرای تحلیل کامل» بزنید.');
  };

  const hasAnovaResults = Boolean(result && Object.keys(result.anovaResults || {}).length > 0);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="بازگشت به جدول داده"
          >
            ←
          </button>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-800 dark:text-white">تحلیل داده‌ها</h2>
            <p className="text-xs sm:text-sm text-slate-500">{currentData.length} مشاهده | {config.traits.length} صفت</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:flex sm:items-center gap-2 sm:gap-3 sm:flex-wrap">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetData}
              className="px-3.5 py-2.5 text-xs sm:text-sm font-bold border border-slate-300 dark:border-slate-600 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              🔄 بازنشانی
            </button>
            <select
              value={method}
              onChange={e => handleMethodChange(e.target.value as ComparisonMethod)}
              className="flex-1 sm:flex-initial px-3 py-2.5 text-xs sm:text-sm font-bold border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-900 text-slate-800 dark:text-white outline-none"
            >
              <option value="DUNCAN">آزمون دانکن (Duncan)</option>
              <option value="TUKEY">آزمون Tukey HSD</option>
              <option value="LSD">آزمون حداقل اختلاف (LSD)</option>
              <option value="DUNNETT">آزمون دانت (Dunnett - با شاهد)</option>
              <option value="SNK">آزمون SNK</option>
            </select>
          </div>
          <button
            type="button"
            onClick={handleRunAnalysis}
            disabled={running}
            className="w-full sm:w-auto px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl font-black text-sm shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-transform disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {running ? <><span className="animate-spin">⏳</span> در حال محاسبه...</> : <>▶ اجرای تحلیل کامل</>}
          </button>
        </div>
      </div>

      {/* Inline Error / Status Feedback */}
      {analysisError && (
        <div className="p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 rounded-2xl text-xs sm:text-sm text-red-800 dark:text-red-200 flex items-center justify-between gap-3 flex-wrap">
          <span>⚠️ {analysisError}</span>
          <button
            type="button"
            onClick={onBack}
            className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700"
          >
            ویرایش جدول داده
          </button>
        </div>
      )}

      {statusMessage && !analysisError && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-xs sm:text-sm text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-2">
          <span className="font-bold">✅ {statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-xs opacity-70 hover:opacity-100 px-1.5"
            aria-label="بستن پیام"
          >
            ✕
          </button>
        </div>
      )}

      {/* Tabs */}
      <div ref={resultsRef} className="flex gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl overflow-x-auto scroll-mt-20">
        {TABS.map(tab => (
          <button
            type="button"
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            disabled={tab.id !== 'descriptive' && !hasAnovaResults}
            className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
              activeTab === tab.id
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm border border-slate-200 dark:border-slate-700'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <span>{tab.emoji}</span> {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div>
        {activeTab === 'descriptive' && (
          <DescriptiveStats stats={descriptiveStats} bartlett={liveBartlett} onTransform={handleTransform} />
        )}
        {activeTab === 'anova' && hasAnovaResults && result && (
          <AnovaTable results={result.anovaResults} />
        )}
        {activeTab === 'comparison' && hasAnovaResults && result && (
          <MeanComparisonTable results={result.postHocResults} />
        )}
        {activeTab === 'contrasts' && hasAnovaResults && result && (
          <ContrastsPanel data={currentData} config={config} result={result} />
        )}
        {activeTab === 'software' && hasAnovaResults && result && (
          <SoftwareCodePanel softwareCode={result.softwareCode} />
        )}
        {activeTab === 'charts' && hasAnovaResults && result && (
          <Visualizations data={currentData} result={result} />
        )}
        {activeTab === 'tutor' && hasAnovaResults && result && tutorReport && (
          <TutorPanel report={tutorReport} />
        )}
        {activeTab === 'report' && hasAnovaResults && result && (
          <FinalReport
            designType={designType}
            config={config}
            result={result}
            onRequireAuth={onRequireAuth}
            onUserUpdated={onUserUpdated}
          />
        )}
        {activeTab !== 'descriptive' && !hasAnovaResults && (
          <div className="text-center py-12 px-4 text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <p className="text-4xl mb-3">▶</p>
            <p className="text-base sm:text-lg font-bold text-slate-700 dark:text-slate-200">ابتدا تحلیل را اجرا کنید</p>
            <p className="text-xs sm:text-sm mt-1.5">روی دکمه «اجرای تحلیل کامل» در بالای صفحه بزنید</p>
            <button
              type="button"
              onClick={handleRunAnalysis}
              disabled={running}
              className="mt-4 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-black shadow-md"
            >
              ▶ اجرای تحلیل کامل
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
