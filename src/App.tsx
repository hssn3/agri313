import React, { useState, useEffect, useCallback } from 'react';
import { DesignType, ExperimentalConfig, DataRow, AnalysisResult } from './types';
import { DESIGNS } from './constants';
import { DesignCard } from './components/DesignCard';
import { DataEntryForm } from './components/DataEntryForm';
import { DataTable } from './components/DataTable';
import { AnalysisPage } from './pages/AnalysisPage';
import { AdminPage } from './pages/AdminPage';
import { ProjectHistory } from './components/ProjectHistory';
import { FeatureRoadmap } from './components/FeatureRoadmap';
import { ComprehensiveBookGuide } from './components/ComprehensiveBookGuide';
import { AuthModal } from './components/AuthModal';
import { HistoryStore, ProjectRecord } from './services/historyStore';
import { getSampleData } from './services/sampleData';
import { runLocalAnalysis } from './services/localEngine';
import { BOOK_URL } from './services/apiBase';
import {
  type AuthSystemStatus,
  type StudentUser,
  fetchAuthStatus,
  consumeActionToken,
} from './services/authStore';
import { DESIGNS as DESIGN_LIST } from './constants';

type AppView = 'HOME' | 'CONFIG' | 'TABLE' | 'ANALYSIS' | 'ADMIN' | 'HISTORY';

const APP_VERSION = (window as any).__APP_VERSION__ ?? '2.0.0';

const App: React.FC = () => {
  const [dark, setDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  const [view, setView] = useState<AppView>('HOME');
  const [selectedDesign, setSelectedDesign] = useState<DesignType | null>(null);
  const [config, setConfig] = useState<ExperimentalConfig | null>(null);
  const [tableData, setTableData] = useState<DataRow[]>([]);
  const [lastResult, setLastResult] = useState<AnalysisResult | null>(null);
  const [historyRefresh, setHistoryRefresh] = useState(0);
  const [projectCount, setProjectCount] = useState(0);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReason, setAuthReason] = useState('');
  const [authStatus, setAuthStatus] = useState<AuthSystemStatus>({
    isAuthenticated: false,
    mode: 'token',
    trialTokens: 3,
    tokenCostAnalysis: 1,
    tokenCostExcel: 1,
    supportContact: '',
    user: null,
  });

  const refreshAuth = useCallback(() => {
    fetchAuthStatus().then(setAuthStatus).catch(() => {});
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  useEffect(() => {
    setProjectCount(HistoryStore.count());
  }, [historyRefresh]);

  const scrollTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const handleDesignSelect = (id: string) => {
    setSelectedDesign(id as DesignType);
    setActiveProjectId(null);
    setLastResult(null);
    setView('CONFIG');
    scrollTop();
  };

  // اجرای سریع مثال کتاب در ۱ کلیک
  const handleQuickDemo = (designId: string) => {
    const dType = designId as DesignType;
    const sample = getSampleData(dType);
    if (!sample) return;

    setSelectedDesign(dType);
    setConfig(sample.config);
    setTableData(sample.data);

    try {
      const res = runLocalAnalysis({
        data: sample.data,
        traits: sample.config.traits,
        designType: dType,
        config: sample.config,
        method: 'DUNCAN',
      });
      setLastResult(res);

      const designInfo = DESIGN_LIST.find(d => d.id === dType);
      const payload = {
        title: `${sample.title} (مثال کتاب دکتر پیغمبری)`,
        designType: dType,
        designTitle: designInfo?.title ?? dType,
        researcherName: sample.config.researcherName ?? 'دکتر سیدعلی پیغمبری',
        config: sample.config,
        data: sample.data,
        result: res,
      };
      const rec = HistoryStore.save(payload);
      setActiveProjectId(rec.id);
      setHistoryRefresh(n => n + 1);
    } catch (e) {
      console.error('Error running quick demo:', e);
    }

    setView('ANALYSIS');
    scrollTop();
  };

  // ذخیره نتیجه تحلیل در history
  const handleAnalysisDone = useCallback((result: AnalysisResult, data: DataRow[], cfg: ExperimentalConfig, design: DesignType) => {
    setLastResult(result);
    const designInfo = DESIGN_LIST.find(d => d.id === design);
    const payload = {
      title: cfg.researchTitle || `${designInfo?.title ?? design} — ${new Date().toLocaleDateString('fa-IR')}`,
      designType: design,
      designTitle: designInfo?.title ?? design,
      researcherName: cfg.researcherName ?? '',
      config: cfg,
      data,
      result,
    };
    if (activeProjectId) {
      HistoryStore.update(activeProjectId, payload);
    } else {
      const rec = HistoryStore.save(payload);
      setActiveProjectId(rec.id);
    }
    setHistoryRefresh(n => n + 1);
  }, [activeProjectId]);

  // بارگذاری پروژه از history
  const handleLoadProject = (record: ProjectRecord) => {
    setSelectedDesign(record.designType);
    setActiveProjectId(record.id);
    setConfig(record.config);
    setTableData(record.data);
    setLastResult(record.result);
    setView('ANALYSIS');
    scrollTop();
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          {/* Logo */}
          <button onClick={() => { setView('HOME'); scrollTop(); }}
            className="flex items-center gap-2 text-lg font-black text-slate-800 dark:text-white hover:opacity-80 transition-opacity">
            <span className="text-2xl">🌱</span>
            <span className="hidden sm:block bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
              SmartAgri Analyze
            </span>
            <span className="hidden md:block text-xs font-mono text-slate-400">v{APP_VERSION}</span>
          </button>

          {/* Nav Links */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* breadcrumb */}
            {view !== 'HOME' && view !== 'HISTORY' && view !== 'ADMIN' && (
              <div className="hidden md:flex items-center gap-1 text-xs text-slate-400 ml-2">
                <span className="cursor-pointer hover:text-blue-500" onClick={() => { setView('HOME'); scrollTop(); }}>خانه</span>
                {view === 'CONFIG' && <><span>/</span><span>تنظیمات</span></>}
                {view === 'TABLE' && <><span>/</span><span>داده</span></>}
                {view === 'ANALYSIS' && <><span>/</span><span>تحلیل</span></>}
              </div>
            )}

            {/* History button */}
            <button
              onClick={() => { setView('HISTORY'); scrollTop(); }}
              title="پروژه‌های قبلی"
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${view === 'HISTORY' ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>
              📂 پروژه‌ها
              {projectCount > 0 && (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${view === 'HISTORY' ? 'bg-white/20 text-white' : 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300'}`}>
                  {projectCount}
                </span>
              )}
            </button>

            {/* راهنمای جامع و مرجع علمی */}
            <button
              onClick={() => setGuideOpen(true)}
              title="راهنمای جامع علمی، فلوچارت انتخاب طرح و مفاهیم کتاب"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-md transition-all hover:scale-105"
            >
              🎓 راهنمای جامع علمی
            </button>

            {/* منبع: کتاب دیجیتال دکتر پیغمبری */}
            <a
              href={BOOK_URL}
              target="_blank"
              rel="noreferrer"
              title="مشاهده متن کامل و اسکن‌های کتاب «طرح‌های آزمایشی در علوم کشاورزی» دکتر سیدعلی پیغمبری"
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 text-xs font-bold hover:bg-emerald-100 transition-colors"
            >
              📖 کتاب منبع
            </a>

            {/* کیف‌پول توکن و حساب دانشجویی */}
            <button
              onClick={() => { setAuthReason(''); setAuthModalOpen(true); }}
              title="حساب کاربری دانشجویی و شارژ توکن"
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-black transition-all ${
                authStatus.user
                  ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 hover:bg-amber-100'
                  : 'border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100'
              }`}
            >
              <span>🎟️</span>
              {authStatus.user ? (
                <span>
                  {authStatus.user.name.split(' ')[0]} ·{' '}
                  <strong className="font-mono">
                    {authStatus.user.tokensRemaining === -1 ? '∞' : `${authStatus.user.tokensRemaining} توکن`}
                  </strong>
                </span>
              ) : (
                <span>ورود / توکن</span>
              )}
            </button>

            <button onClick={() => { setView('ADMIN'); scrollTop(); }}
              title="پنل مدیریت"
              className={`p-2 rounded-xl border transition-colors text-sm ${view === 'ADMIN' ? 'bg-slate-800 dark:bg-white text-white dark:text-slate-900 border-transparent' : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500'}`}>
              ⚙️
            </button>
            <button onClick={() => setDark(!dark)}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-sm">
              {dark ? '☀️' : '🌙'}
            </button>
          </div>
        </div>
      </nav>

      {/* Main */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-32">

        {/* HOME */}
        {view === 'HOME' && (
          <div className="space-y-12">
            {/* Hero */}
            <section className="text-center pt-8 pb-4">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold mb-6">
                🌾 نسخه ۲ جامع: منطبق بر کتاب «طرح‌های آزمایشی در علوم کشاورزی» — دکتر سیدعلی پیغمبری (دانشگاه تهران)
              </div>
              <h1 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-white mb-4 leading-tight">
                سامانه هوشمند تحلیل و آموزش<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-500 to-emerald-500">
                  طرح‌های آزمایشی در علوم کشاورزی
                </span>
              </h1>
              <p className="max-w-3xl mx-auto text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                تحلیل کامل واریانس (ANOVA)، محاسبه ضریب تغییرات (CV%)، خطاهای چندگانه، برآورد داده گمشده یتس،
                آزمون‌های مقایسه میانگین دانکن، توکی، LSD و دانت همراه با <strong>تولید کدهای رسمی SAS و R</strong> برای دفاع و مقالات علمی.
              </p>
              <div className="flex items-center justify-center gap-8 mt-8 flex-wrap">
                {[['۵','طرح استاندارد'],['۵','آزمون مقایسه میانگین'],['۴۲۲','صفحه کتاب منبع'],['۱۰۰٪','کدهای SAS و R']].map(([n,l]) => (
                  <div key={l} className="text-center">
                    <p className="text-3xl font-black text-blue-600 dark:text-blue-400">{n}</p>
                    <p className="text-xs text-slate-500 mt-1">{l}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Design Cards */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-black text-slate-700 dark:text-slate-200">
                  طرح آزمایشی خود را انتخاب کنید یا مثال کتاب را با ۱ کلیک اجرا نمایید:
                </h2>
                <button
                  onClick={() => setGuideOpen(true)}
                  className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                >
                  <span>کدام طرح مناسب آزمایش من است؟</span>
                  <span>←</span>
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {DESIGNS.map(d => (
                  <DesignCard
                    key={d.id}
                    design={d}
                    onClick={handleDesignSelect}
                    onQuickDemo={handleQuickDemo}
                  />
                ))}
              </div>
            </section>

            {/* Recent Projects */}
            {projectCount > 0 && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-black text-slate-700 dark:text-slate-200">آخرین پروژه‌ها</h2>
                  <button onClick={() => { setView('HISTORY'); scrollTop(); }}
                    className="text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline">
                    مشاهده همه ←
                  </button>
                </div>
                <ProjectHistory onLoad={handleLoadProject} refreshTrigger={historyRefresh} />
              </section>
            )}

            {/* Features */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                { icon:'🧮', title:'محاسبات دستی عددی و جبری', desc:'جای‌گذاری مقادیر عددی واقعی در فرمول‌های کتاب (CF, SS, MS, F) مناسب ارائه به استاد' },
                { icon:'💻', title:'تولید کدهای SAS و R', desc:'سینتکس رسمی PROC GLM در SAS و agricolae در R همراه با شبیه‌سازی دقیق خروجی سیستم SAS' },
                { icon:'📖', title:'کتاب منبع دیجیتال ورق‌زدنی', desc:'تطبیق صفحه به صفحه متن با اسکن‌های کتاب دکتر پیغمبری انتشارات دانشگاه تهران' },
              ].map(({ icon, title, desc }) => (
                <div key={title} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 flex gap-4">
                  <span className="text-3xl">{icon}</span>
                  <div>
                    <h3 className="font-black text-slate-800 dark:text-white mb-1">{title}</h3>
                    <p className="text-sm text-slate-500 leading-relaxed">{desc}</p>
                  </div>
                </div>
              ))}
            </section>
          </div>
        )}

        {/* HISTORY */}
        {view === 'HISTORY' && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex items-center gap-3">
              <button onClick={() => { setView('HOME'); scrollTop(); }}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">←</button>
              <div>
                <h2 className="text-2xl font-black text-slate-800 dark:text-white">پروژه‌های ذخیره‌شده</h2>
                <p className="text-sm text-slate-500">{projectCount} پروژه</p>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-5">
              <ProjectHistory onLoad={handleLoadProject} refreshTrigger={historyRefresh} />
            </div>
          </div>
        )}

        {/* CONFIG */}
        {view === 'CONFIG' && selectedDesign && (
          <DataEntryForm
            designType={selectedDesign}
            onBack={() => { setView('HOME'); scrollTop(); }}
            onSubmit={(cfg) => { setConfig(cfg); setView('TABLE'); scrollTop(); }}
          />
        )}

        {/* TABLE */}
        {view === 'TABLE' && selectedDesign && config && (
          <DataTable
            designType={selectedDesign}
            config={config}
            onBack={() => { setView('CONFIG'); scrollTop(); }}
            onConfigChange={setConfig}
            onStartAnalysis={async (d) => {
              const check = await consumeActionToken('analysis');
              if (!check.allowed) {
                setAuthReason(check.error || 'برای اجرای تحلیل روی داده‌های شخصی، توکن لازم است.');
                setAuthModalOpen(true);
                return;
              }
              if (check.user) {
                setAuthStatus(prev => ({ ...prev, isAuthenticated: true, user: check.user }));
              }
              setTableData(d);
              setView('ANALYSIS');
              scrollTop();
            }}
          />
        )}

        {/* ANALYSIS */}
        {view === 'ANALYSIS' && selectedDesign && config && (
          <AnalysisPage
            data={tableData}
            config={config}
            designType={selectedDesign}
            onBack={() => { setView('TABLE'); scrollTop(); }}
            onAnalysisDone={(result, liveData) => handleAnalysisDone(result, liveData, config, selectedDesign)}
            onRequireAuth={(msg) => { setAuthReason(msg); setAuthModalOpen(true); }}
            onUserUpdated={(u: StudentUser | null) =>
              setAuthStatus(prev => ({ ...prev, isAuthenticated: Boolean(u), user: u }))
            }
          />
        )}

        {/* ADMIN */}
        {view === 'ADMIN' && (
          <AdminPage onBack={() => { setView('HOME'); scrollTop(); }} />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-8 px-6 text-center text-sm text-slate-400 no-print">
        <p className="font-bold">SmartAgri Analyze v{APP_VERSION} &copy; 2024</p>
        <p className="text-xs mt-1">
          بر اساس مرجع علمی: کتاب «طرح‌های آزمایشی در علوم کشاورزی» تألیف دکتر سیدعلی پیغمبری — دانشگاه تهران
        </p>
        <div className="flex items-center justify-center gap-4 mt-2">
          <button
            onClick={() => setGuideOpen(true)}
            className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            راهنمای علمی و مفاهیم کتاب
          </button>
          <span>•</span>
          <a
            href={BOOK_URL}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-blue-500 hover:underline"
          >
            مشاهده کتاب دیجیتال
          </a>
        </div>
      </footer>

      {/* Floating Roadmap Button */}
      <FeatureRoadmap />

      {/* Comprehensive Book Guide Modal */}
      <ComprehensiveBookGuide isOpen={guideOpen} onClose={() => setGuideOpen(false)} />

      {/* Student Auth & Token Wallet Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => { setAuthModalOpen(false); setAuthReason(''); }}
        authStatus={authStatus}
        reasonMessage={authReason}
        onUserUpdated={(u) => {
          setAuthStatus(prev => ({ ...prev, isAuthenticated: Boolean(u), user: u }));
          if (u) setAuthReason('');
        }}
      />
    </div>
  );
};

export default App;
