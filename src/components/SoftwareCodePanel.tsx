import React, { useState } from 'react';
import type { SoftwareCodePack } from '../types/index.js';
import { useBookRef, BookRefLink } from '../contexts/BookRefContext';

interface Props {
  softwareCode?: SoftwareCodePack;
}

type Tab = 'sas' | 'sas_output' | 'r' | 'spss' | 'mstat';

export const SoftwareCodePanel: React.FC<Props> = ({ softwareCode }) => {
  const { showBookRef } = useBookRef();
  const [activeTab, setActiveTab] = useState<Tab>('sas');
  const [copied, setCopied] = useState(false);

  if (!softwareCode) {
    return (
      <div className="p-8 text-center bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-500">
        کد نرم‌افزاری برای این تحلیل در دسترس نیست.
      </div>
    );
  }

  const getActiveCode = () => {
    switch (activeTab) {
      case 'sas': return showBookRef ? softwareCode.sasCode : (softwareCode.sasCodeClean || softwareCode.sasCode);
      case 'sas_output': return softwareCode.sasOutput;
      case 'r': return softwareCode.rCode;
      case 'spss': return softwareCode.spssCode;
      case 'mstat': return softwareCode.mstatCode;
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(getActiveCode());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const ext = activeTab === 'r' ? 'R' : activeTab === 'spss' ? 'sps' : 'sas';
    const blob = new Blob([getActiveCode()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smartagri_script.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Banner */}
      <div className="bg-gradient-to-r from-blue-900/90 to-indigo-900/90 text-white p-5 rounded-2xl border border-blue-700/50 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xl">💻</span>
            <h3 className="text-lg font-black">
              {showBookRef ? 'کدها و خروجی‌های نرم‌افزارهای آماری کتاب' : 'کدها و خروجی‌های نرم‌افزارهای آماری (SAS / R / SPSS)'}
            </h3>
          </div>
          <p className="text-xs text-blue-200 leading-relaxed max-w-2xl">
            تمام کدهای زیر دقیقاً بر اساس سینتکس رسمی SAS (PROC GLM)، R (agricolae)، SPSS و MSTAT-C برای داده‌های این آزمایش تولید شده‌اند و مستقیماً قابل اجرا هستند.
          </p>
          {showBookRef && softwareCode.bookCitation && (
            <div className="mt-2">
              <BookRefLink
                label={softwareCode.bookCitation}
                page={softwareCode.bookPage}
                className="!bg-amber-400/20 !text-amber-200 !border-amber-400/40 hover:!bg-amber-400/30"
              />
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 self-end md:self-center">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-colors border border-white/20"
          >
            {copied ? '✅ کپی شد' : '📋 کپی کد'}
          </button>
          <button
            onClick={handleDownload}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition-colors shadow-md"
          >
            📥 دانلود اسکریپت
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl overflow-x-auto text-xs font-bold">
        <button
          onClick={() => setActiveTab('sas')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all ${
            activeTab === 'sas'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
          }`}
        >
          <span>📊</span>
          <span>{showBookRef ? 'کد رسمی SAS (کتاب پیغمبری)' : 'کد رسمی SAS (PROC GLM)'}</span>
        </button>
        <button
          onClick={() => setActiveTab('sas_output')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all ${
            activeTab === 'sas_output'
              ? 'bg-emerald-700 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
          }`}
        >
          <span>🖥️</span>
          <span>شبیه‌سازی خروجی سیستم SAS (GLM Procedure)</span>
        </button>
        <button
          onClick={() => setActiveTab('r')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all ${
            activeTab === 'r'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
          }`}
        >
          <span>🔵</span>
          <span>اسکریپت زبان R (پکیج agricolae)</span>
        </button>
        <button
          onClick={() => setActiveTab('spss')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all ${
            activeTab === 'spss'
              ? 'bg-red-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
          }`}
        >
          <span>🔴</span>
          <span>سینتکس SPSS</span>
        </button>
        <button
          onClick={() => setActiveTab('mstat')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all ${
            activeTab === 'mstat'
              ? 'bg-amber-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
          }`}
        >
          <span>🟡</span>
          <span>دستورات MSTAT-C</span>
        </button>
      </div>

      {/* Code Box */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-800 shadow-2xl">
        <div className="bg-slate-900 text-slate-400 px-4 py-2.5 text-xs font-mono flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-500 inline-block"></span>
            <span className="w-3 h-3 rounded-full bg-yellow-500 inline-block"></span>
            <span className="w-3 h-3 rounded-full bg-green-500 inline-block"></span>
            <span className="ml-2 font-bold text-slate-300">
              {activeTab === 'sas' && 'SAS Program — PROC GLM / ANOVA'}
              {activeTab === 'sas_output' && 'The SAS System Output (Monospace Terminal)'}
              {activeTab === 'r' && 'R Script — agricolae / stats'}
              {activeTab === 'spss' && 'IBM SPSS Statistics Syntax'}
              {activeTab === 'mstat' && 'MSTAT-C Command Cards'}
            </span>
          </div>
          <button
            onClick={handleCopy}
            className="hover:text-white transition-colors text-[11px] bg-slate-800 px-2.5 py-1 rounded-md"
          >
            {copied ? '✓ کپی شد' : 'کپی'}
          </button>
        </div>

        <pre
          className={`p-6 text-sm font-mono overflow-x-auto leading-relaxed max-h-[500px] ${
            activeTab === 'sas_output'
              ? 'bg-black text-emerald-400 font-bold'
              : 'bg-slate-950 text-emerald-300'
          }`}
          dir="ltr"
        >
          <code>{getActiveCode()}</code>
        </pre>
      </div>

      {/* Pedagogical Commentary */}
      <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-2xl p-5 text-xs text-amber-900 dark:text-amber-200 space-y-2">
        <p className="font-bold flex items-center gap-1.5 text-sm">
          <span>💡</span>
          <span>نکات کلیدی در اجرای نرم‌افزارهای آماری:</span>
        </p>
        <ul className="list-disc list-inside space-y-1 leading-relaxed mr-2">
          <li>
            در نرم‌افزار <strong>SAS</strong>، دستور <code className="font-mono bg-amber-200/50 dark:bg-amber-900/50 px-1 rounded">PROC GLM</code> نسبت به <code className="font-mono bg-amber-200/50 dark:bg-amber-900/50 px-1 rounded">PROC ANOVA</code> برتری دارد، زیرا برای داده‌های نامتعادل و دارای دادهٔ گمشده مناسب است.
          </li>
          <li>
            در طرح‌های کرت‌های خردشده (Split-Plot)، حتماً باید از عبارت <code className="font-mono bg-amber-200/50 dark:bg-amber-900/50 px-1 rounded">TEST H=mainPlot E=block*mainPlot;</code> استفاده شود تا فاکتور کرت اصلی بر اساس خطای الف (Error a) آزمون شود
            {showBookRef && <> <BookRefLink label="برنامه SAS کرت خردشده" page={326} /></>}.
          </li>
          <li>
            در پکیج <strong>R agricolae</strong>، توابع <code className="font-mono bg-amber-200/50 dark:bg-amber-900/50 px-1 rounded">duncan.test</code>، <code className="font-mono bg-amber-200/50 dark:bg-amber-900/50 px-1 rounded">HSD.test</code> و <code className="font-mono bg-amber-200/50 dark:bg-amber-900/50 px-1 rounded">LSD.test</code> با حروف گروه‌بندی خروجی یکسانی با محاسبات این سامانه تولید می‌کنند.
          </li>
        </ul>
      </div>
    </div>
  );
};
