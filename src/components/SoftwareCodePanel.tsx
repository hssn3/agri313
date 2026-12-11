import React, { useRef, useState } from 'react';
import type { SoftwareCodePack } from '../types/index.js';
import { useBookRef, BookRefLink } from '../contexts/BookRefContext';

interface Props {
  softwareCode?: SoftwareCodePack;
}

type Tab = 'sas_ods' | 'sas_output' | 'sas' | 'r' | 'spss' | 'mstat';
type SasSectionFilter = 'all' | 'glm' | 'univariate' | 'corr' | 'reg';

export const SoftwareCodePanel: React.FC<Props> = ({ softwareCode }) => {
  const { showBookRef } = useBookRef();
  const [activeTab, setActiveTab] = useState<Tab>(softwareCode?.sasOdsHtml ? 'sas_ods' : 'sas');
  const [sasFilter, setSasFilter] = useState<SasSectionFilter>('all');
  const [copied, setCopied] = useState<'none' | 'code' | 'word'>('none');
  const iframeRef = useRef<HTMLIFrameElement>(null);

  if (!softwareCode) {
    return (
      <div className="p-8 text-center bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-500">
        کد و خروجی نرم‌افزاری برای این تحلیل در دسترس نیست.
      </div>
    );
  }

  const getSasListingContent = () => {
    if (sasFilter === 'all' || !softwareCode.sasSections) return softwareCode.sasOutput;
    if (sasFilter === 'glm') return softwareCode.sasSections.glm;
    if (sasFilter === 'univariate') return softwareCode.sasSections.univariate || softwareCode.sasOutput;
    if (sasFilter === 'corr') return softwareCode.sasSections.corr || softwareCode.sasOutput;
    if (sasFilter === 'reg') return softwareCode.sasSections.reg || softwareCode.sasOutput;
    return softwareCode.sasOutput;
  };

  const getActiveCode = () => {
    switch (activeTab) {
      case 'sas_ods': return softwareCode.sasOdsHtml || softwareCode.sasOutput;
      case 'sas_output': return getSasListingContent();
      case 'sas': return showBookRef ? softwareCode.sasCode : (softwareCode.sasCodeClean || softwareCode.sasCode);
      case 'r': return softwareCode.rCode;
      case 'spss': return softwareCode.spssCode;
      case 'mstat': return softwareCode.mstatCode;
    }
  };

  const triggerDownload = (content: string, filename: string, mime = 'text/plain;charset=utf-8') => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(getActiveCode());
      setCopied('code');
      setTimeout(() => setCopied('none'), 2200);
    } catch {
      // ignore clipboard errors in restricted frames
    }
  };

  const handleCopyForWord = async () => {
    const html = softwareCode.sasOdsHtml;
    const plain = softwareCode.sasOutput;
    try {
      if (html && typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        const item = new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([plain], { type: 'text/plain' }),
        });
        await navigator.clipboard.write([item]);
      } else {
        await navigator.clipboard.writeText(plain);
      }
      setCopied('word');
      setTimeout(() => setCopied('none'), 2400);
    } catch {
      try {
        await navigator.clipboard.writeText(plain);
        setCopied('word');
        setTimeout(() => setCopied('none'), 2400);
      } catch {
        // ignore
      }
    }
  };

  const handlePrintOds = () => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.focus();
      iframeRef.current.contentWindow.print();
    } else if (softwareCode.sasOdsHtml) {
      const win = window.open('', '_blank', 'width=980,height=760');
      if (win) {
        win.document.open();
        win.document.write(softwareCode.sasOdsHtml);
        win.document.close();
        win.focus();
        setTimeout(() => win.print(), 250);
      }
    }
  };

  const handleDownload = () => {
    if (activeTab === 'sas_ods' && softwareCode.sasOdsHtml) {
      triggerDownload(softwareCode.sasOdsHtml, 'smartagri_sas94_ods.html', 'text/html;charset=utf-8');
      return;
    }
    if (activeTab === 'sas_output') {
      triggerDownload(getSasListingContent(), 'smartagri_sas94_output.lst', 'text/plain;charset=utf-8');
      return;
    }
    const meta: Record<Exclude<Tab, 'sas_ods' | 'sas_output'>, { name: string }> = {
      sas: { name: 'smartagri_program.sas' },
      r: { name: 'smartagri_script.R' },
      spss: { name: 'smartagri_syntax.sps' },
      mstat: { name: 'smartagri_mstat.txt' },
    };
    triggerDownload(getActiveCode(), meta[activeTab as Exclude<Tab, 'sas_ods' | 'sas_output'>].name);
  };

  const hasUni = Boolean(softwareCode.sasSections?.univariate);
  const hasCorr = Boolean(softwareCode.sasSections?.corr);
  const hasReg = Boolean(softwareCode.sasSections?.reg);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Banner */}
      <div className="bg-gradient-to-r from-blue-900/95 via-indigo-900/95 to-slate-900/95 text-white p-5 rounded-2xl border border-blue-700/50 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="text-xl">🖥️</span>
            <h3 className="text-lg font-black">
              خروجی کامل SAS 9.4 (ODS HTMLBlue و .lst) + کدهای SAS / R / SPSS
            </h3>
            <span className="px-2 py-0.5 text-[11px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 rounded-full">
              PROC GLM · MEANS · UNIVARIATE{hasCorr ? ' · CORR · REG' : ''}
            </span>
          </div>
          <p className="text-xs text-blue-200 leading-relaxed max-w-3xl">
            خروجی کامل استاندارد SAS 9.4 شامل اطلاعات سطوح کلاسی، جداول ANOVA (Type I و Type III)، آزمون خطای فرعی/کرت اصلی، همگنی واریانس بارتلت، حروف مقایسه میانگین (MEANS)، نرمالیتی شاپیرو-ویلک (PROC UNIVARIATE) و در صورت چندصفته بودن، ماتریس همبستگی (PROC CORR) و رگرسیون (PROC REG) به‌صورت مستقیم و قابل کپی در Word تولید شده است.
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
        <div className="flex items-center gap-2 flex-wrap self-end lg:self-center">
          {activeTab === 'sas_ods' && softwareCode.sasOdsHtml ? (
            <>
              <button
                type="button"
                onClick={handleCopyForWord}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-colors border border-white/20"
              >
                {copied === 'word' ? '✅ آماده پیست در Word' : '📋 کپی جداول برای Word'}
              </button>
              <button
                type="button"
                onClick={handlePrintOds}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold transition-colors shadow-md"
              >
                🖨️ چاپ / PDF
              </button>
              <button
                type="button"
                onClick={() => triggerDownload(softwareCode.sasOdsHtml!, 'smartagri_sas94_ods.html', 'text/html;charset=utf-8')}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors shadow-md"
              >
                🌐 دانلود ODS (.html)
              </button>
              <button
                type="button"
                onClick={() => triggerDownload(softwareCode.sasOutput, 'smartagri_sas94_output.lst')}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-xs font-bold transition-colors border border-white/15"
              >
                📥 دانلود (.lst)
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-colors border border-white/20"
              >
                {copied === 'code' ? '✅ کپی شد' : '📋 کپی'}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="flex items-center gap-1.5 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition-colors shadow-md"
              >
                📥 {activeTab === 'sas_output' ? 'دانلود خروجی (.lst)' : 'دانلود اسکریپت'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl overflow-x-auto text-xs font-bold">
        {softwareCode.sasOdsHtml && (
          <button
            type="button"
            onClick={() => setActiveTab('sas_ods')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl whitespace-nowrap transition-all ${
              activeTab === 'sas_ods'
                ? 'bg-emerald-700 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
            }`}
          >
            <span>🌐</span>
            <span>خروجی SAS 9.4 (ODS HTMLBlue)</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setActiveTab('sas_output')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl whitespace-nowrap transition-all ${
            activeTab === 'sas_output'
              ? 'bg-teal-700 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
          }`}
        >
          <span>🖥️</span>
          <span>خروجی متنی SAS (.lst)</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('sas')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl whitespace-nowrap transition-all ${
            activeTab === 'sas'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
          }`}
        >
          <span>📊</span>
          <span>{showBookRef ? 'کد رسمی SAS 9.4 (کتاب پیغمبری)' : 'کد رسمی SAS 9.4 (.sas)'}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('r')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl whitespace-nowrap transition-all ${
            activeTab === 'r'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
          }`}
        >
          <span>🔵</span>
          <span>اسکریپت R (agricolae)</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('spss')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl whitespace-nowrap transition-all ${
            activeTab === 'spss'
              ? 'bg-red-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
          }`}
        >
          <span>🔴</span>
          <span>سینتکس SPSS</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('mstat')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl whitespace-nowrap transition-all ${
            activeTab === 'mstat'
              ? 'bg-amber-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
          }`}
        >
          <span>🟡</span>
          <span>دستورات MSTAT-C</span>
        </button>
      </div>

      {/* Procedure Filter Pills for .lst Tab */}
      {activeTab === 'sas_output' && softwareCode.sasSections && (
        <div className="flex items-center gap-2 flex-wrap text-xs">
          <span className="font-bold text-slate-600 dark:text-slate-300">فیلتر رویه SAS:</span>
          {[
            { id: 'all' as SasSectionFilter, label: 'همه رویه‌ها (کامل)', show: true },
            { id: 'glm' as SasSectionFilter, label: 'PROC GLM + MEANS', show: true },
            { id: 'univariate' as SasSectionFilter, label: 'PROC UNIVARIATE', show: hasUni },
            { id: 'corr' as SasSectionFilter, label: 'PROC CORR', show: hasCorr },
            { id: 'reg' as SasSectionFilter, label: 'PROC REG', show: hasReg },
          ]
            .filter(item => item.show)
            .map(item => (
              <button
                type="button"
                key={item.id}
                onClick={() => setSasFilter(item.id)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-colors border ${
                  sasFilter === item.id
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            ))}
        </div>
      )}

      {/* Main Viewer */}
      {activeTab === 'sas_ods' && softwareCode.sasOdsHtml ? (
        <div className="rounded-2xl overflow-hidden border border-slate-300 dark:border-slate-700 shadow-xl bg-white">
          <div className="bg-[#112277] text-white px-4 py-2.5 text-xs font-mono flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block"></span>
              <span className="font-bold">SAS 9.4 Results Viewer — ODS HTMLBlue</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyForWord}
                className="px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 transition-colors text-[11px]"
              >
                {copied === 'word' ? '✓ کپی شد' : 'کپی برای Word'}
              </button>
              <button
                type="button"
                onClick={handlePrintOds}
                className="px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 transition-colors text-[11px]"
              >
                چاپ / PDF
              </button>
            </div>
          </div>
          <iframe
            ref={iframeRef}
            title="SAS 9.4 ODS HTMLBlue Output"
            srcDoc={softwareCode.sasOdsHtml}
            sandbox="allow-same-origin allow-modals"
            className="w-full h-[640px] bg-white border-0"
          />
        </div>
      ) : (
        <div className="relative rounded-2xl overflow-hidden border border-slate-800 shadow-2xl">
          <div className="bg-slate-900 text-slate-400 px-4 py-2.5 text-xs font-mono flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-red-500 inline-block"></span>
              <span className="w-3 h-3 rounded-full bg-yellow-500 inline-block"></span>
              <span className="w-3 h-3 rounded-full bg-green-500 inline-block"></span>
              <span className="ml-2 font-bold text-slate-300">
                {activeTab === 'sas' && 'SAS 9.4 Program — PROC GLM / UNIVARIATE / CORR / REG'}
                {activeTab === 'sas_output' && 'The SAS System — Classic Listing Output (.lst)'}
                {activeTab === 'r' && 'R Script — agricolae / stats'}
                {activeTab === 'spss' && 'IBM SPSS Statistics Syntax'}
                {activeTab === 'mstat' && 'MSTAT-C Command Cards'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="hover:text-white transition-colors text-[11px] bg-slate-800 px-2.5 py-1 rounded-md"
            >
              {copied === 'code' ? '✓ کپی شد' : 'کپی'}
            </button>
          </div>

          <pre
            className={`p-6 text-xs sm:text-sm font-mono overflow-x-auto leading-relaxed max-h-[600px] ${
              activeTab === 'sas_output'
                ? 'bg-black text-emerald-400'
                : 'bg-slate-950 text-emerald-300'
            }`}
            dir="ltr"
          >
            <code>{getActiveCode()}</code>
          </pre>
        </div>
      )}

      {/* Pedagogical Commentary */}
      <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-2xl p-5 text-xs text-amber-900 dark:text-amber-200 space-y-2">
        <p className="font-bold flex items-center gap-1.5 text-sm">
          <span>💡</span>
          <span>نکات کلیدی در استفاده از خروجی SAS 9.4 و نرم‌افزارهای آماری:</span>
        </p>
        <ul className="list-disc list-inside space-y-1 leading-relaxed mr-2">
          <li>
            برای پیوست پایان‌نامه یا مقاله، از تب <strong>«خروجی SAS 9.4 (ODS HTMLBlue)»</strong> دکمه <strong>«کپی جداول برای Word»</strong> یا <strong>«چاپ / PDF»</strong> را بزنید تا جداول رسمی آبی-سفید SAS بدون بهم‌ریختگی منتقل شوند.
          </li>
          <li>
            در طرح‌های کرت‌های خردشده (Split-Plot) و چندمشاهده‌ای (Subsampling)، بخش <strong>Tests of Hypotheses Using the Type III MS as an Error Term</strong> آزمون دقیق کرت اصلی/تیمار بر مبنای خطای الف (Error a) یا خطای آزمایشی را نمایش می‌دهد
            {showBookRef && <> <BookRefLink label="برنامه SAS کرت خردشده" page={326} /></>}.
          </li>
          <li>
            زمانی که بیش از یک صفت در جدول داده تعریف کنید، خروجی‌های <strong>PROC CORR</strong> (ماتریس همبستگی پیرسون با p-value) و <strong>PROC REG</strong> (جدول ANOVA رگرسیون و برآورد ضرایب) نیز به‌صورت خودکار در خروجی SAS تولید می‌شوند.
          </li>
        </ul>
      </div>
    </div>
  );
};
