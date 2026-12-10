import React, { useState, useEffect } from 'react';
import { BOOK_URL } from '../services/apiBase';
import { useBookRef, BookRefLink, getBookPageUrl } from '../contexts/BookRefContext';
import { MathFormula, FormulaSymbolChips, BilingualGlossaryBox, MATH_SYMBOLS } from './MathFormula';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

type GuideTab = 'flowchart' | 'sections' | 'anova' | 'posthoc' | 'transforms' | 'software';

export const ComprehensiveBookGuide: React.FC<Props> = ({ isOpen, onClose }) => {
  const { showBookRef } = useBookRef();
  const [activeTab, setActiveTab] = useState<GuideTab>('flowchart');

  useEffect(() => {
    if (!showBookRef && activeTab === 'sections') {
      setActiveTab('flowchart');
    }
  }, [showBookRef, activeTab]);

  if (!isOpen) return null;

  const tabs: { id: GuideTab; label: string; desc: string }[] = [
    { id: 'flowchart', label: '🗺️ فلوچارت انتخاب طرح', desc: 'راهنمای تصمیم‌گیری' },
    ...(showBookRef ? [{ id: 'sections' as GuideTab, label: '📚 نقشه ۱۱ بخش کتاب', desc: 'سرفصل‌ها و لینک صفحات' }] : []),
    { id: 'anova', label: '🧮 کالبدشکافی شاخص‌های ANOVA', desc: 'CF، CV، EMS، F' },
    { id: 'posthoc', label: '🏆 آزمون‌های مقایسه میانگین', desc: 'دانکن، توکی، LSD، دانت' },
    { id: 'transforms', label: '🔄 داده گمشده و تبدیل‌ها', desc: 'فرمول یتس و ترانسفورماسیون' },
    { id: 'software', label: '💻 راهنمای نرم‌افزارهای آماری', desc: 'SAS، R، SPSS، MSTAT' },
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">

        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-800 via-teal-800 to-indigo-900 text-white flex items-center justify-between border-b border-emerald-700/50">
          <div className="flex items-center gap-3">
            <span className="text-3xl p-2 bg-white/10 rounded-2xl">🎓</span>
            <div>
              <h2 className="text-lg sm:text-xl font-black">
                {showBookRef
                  ? 'راهنمای جامع علمی و مرجع کتاب طرح‌های آزمایشی'
                  : 'راهنمای جامع علمی طرح‌های آزمایشی کشاورزی'}
              </h2>
              <p className="text-xs text-emerald-200 mt-0.5">
                {showBookRef
                  ? 'تألیف دکتر سیدعلی پیغمبری — استاد گروه زراعت و اصلاح نباتات دانشگاه تهران (۴۲۲ صفحه)'
                  : 'اصول انتخاب طرح آزمایشی، تجزیه واریانس، مقایسه میانگین‌ها، تبدیل داده‌ها و کدهای آماری'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {showBookRef && (
              <a
                href={BOOK_URL}
                target="_blank"
                rel="noreferrer"
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition-colors"
              >
                📖 باز کردن کتاب دیجیتال
              </a>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-lg leading-none transition-colors"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-2 p-2 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 overflow-x-auto text-xs font-bold">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2.5 rounded-xl whitespace-nowrap transition-all flex flex-col items-center gap-0.5 ${
                activeTab === t.id
                  ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 shadow-md border border-slate-200 dark:border-slate-700'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-700/60'
              }`}
            >
              <span className="font-bold">{t.label}</span>
              <span className="text-[10px] opacity-75 font-normal">{t.desc}</span>
            </button>
          ))}
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300">

          {/* TAB 1: فلوچارت انتخاب طرح */}
          {activeTab === 'flowchart' && (
            <div className="space-y-6">
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-2xl flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-emerald-900 dark:text-emerald-200 text-base mb-1">
                    🌳 درخت تصمیم‌گیری علمی برای انتخاب طرح آزمایشی کشاورزی
                  </h3>
                  <p className="text-xs text-emerald-700 dark:text-emerald-300">
                    بر اساس اصول کنترل موضعی (Local Control) و یکنواختی محیط آزمایشی
                  </p>
                </div>
                <BookRefLink label="بخش دوم: مبانی آزمایش‌های کشاورزی" page={19} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl border-2 border-blue-200 dark:border-blue-800 bg-blue-50/40 dark:bg-blue-950/20 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-black text-blue-800 dark:text-blue-300">
                      <span className="text-2xl">🌱</span>
                      <span>۱. طرح کاملاً تصادفی (CRD)</span>
                    </div>
                    <BookRefLink label="ص ۲۹" page={29} />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    <strong>شرایط استفاده:</strong> هنگامی که محیط آزمایش کاملاً همگن و یکنواخت است (مانند آزمایشگاه، ژرمیناتور، گلخانه یکنواخت یا گلدانی).
                  </p>
                  <p className="text-xs text-slate-500">
                    <strong>مزیت اصلی:</strong> بیشترین درجات آزادی برای خطا و امکان کار با تکرارهای نامساوی.
                  </p>
                </div>

                <div className="p-5 rounded-2xl border-2 border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-black text-emerald-800 dark:text-emerald-300">
                      <span className="text-2xl">🌾</span>
                      <span>۲. طرح بلوک‌های کامل تصادفی (RCBD)</span>
                    </div>
                    <BookRefLink label="ص ۸۹" page={89} />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    <strong>شرایط استفاده:</strong> وجود یک گرادیان ناهمگنی در مزرعه (مانند شیب زمین، شیب حاصلخیزی، رطوبت خاک یا مسیر آبیاری).
                  </p>
                  <p className="text-xs text-slate-500">
                    <strong>قاعده کلیدی:</strong> بلوک‌ها عمود بر جهت گرادیان تغییرات ایجاد می‌شوند تا داخل هر بلوک حداکثر یکنواختی حاصل گردد.
                  </p>
                </div>

                <div className="p-5 rounded-2xl border-2 border-purple-200 dark:border-purple-800 bg-purple-50/40 dark:bg-purple-950/20 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-black text-purple-800 dark:text-purple-300">
                      <span className="text-2xl">🔲</span>
                      <span>۳. طرح مربع لاتین (LSD)</span>
                    </div>
                    <BookRefLink label="ص ۱۲۹" page={129} />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    <strong>شرایط استفاده:</strong> وجود دو منبع ناهمگنی شناخته‌شده و عمود بر هم (مثلاً شیب زمین در راستای شمال-جنوب و مسیر جریان آب یا باد در راستای شرق-غرب).
                  </p>
                  <p className="text-xs text-slate-500">
                    <strong>محدودیت:</strong> تعداد تیمارها = تعداد سطرها = تعداد ستون‌ها (معمولاً بین ۴ تا ۸ تیمار).
                  </p>
                </div>

                <div className="p-5 rounded-2xl border-2 border-amber-200 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/20 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-black text-amber-800 dark:text-amber-300">
                      <span className="text-2xl">🔬</span>
                      <span>۴. آزمایش‌های فاکتوریل (Factorial)</span>
                    </div>
                    <BookRefLink label="ص ۱۹۹" page={199} />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    <strong>شرایط استفاده:</strong> بررسی هم‌زمان دو یا چند عامل (مانند کود نیتروژن × تاریخ کاشت) و مطالعه اثر متقابل (Interaction) میان آن‌ها در قالب طرح پایه RCBD یا CRD.
                  </p>
                </div>

                <div className="p-5 rounded-2xl border-2 border-rose-200 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/20 space-y-2 md:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-black text-rose-800 dark:text-rose-300">
                      <span className="text-2xl">📐</span>
                      <span>۵. طرح کرت‌های خردشده (Split-Plot)</span>
                    </div>
                    <BookRefLink label="ص ۳۱۳" page={313} />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    <strong>شرایط استفاده:</strong> هنگامی که یکی از فاکتورها به کرت‌های بزرگ‌تری نیاز دارد (مانند سیستم‌های آبیاری، شخم، سم‌پاشی هوایی یا ماشین‌آلات) و فاکتور دیگر (مانند ارقام یا کود) می‌تواند در کرت‌های کوچک‌تر پیاده شود.
                  </p>
                  <p className="text-xs text-slate-500">
                    <strong>ویژگی متمایز:</strong> دو خطای آزمایشی مجزا (خطای الف برای کرت اصلی و خطای ب برای کرت فرعی و اثر متقابل) با دقت بالاتر در کرت‌های فرعی.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: نقشه ۱۱ بخش کتاب (فقط هنگام فعال بودن کلید مراجع کتاب) */}
          {activeTab === 'sections' && showBookRef && (
            <div className="space-y-4">
              <p className="text-xs text-slate-500 font-bold mb-2">
                فهرست کامل ۱۱ بخش تخصصی کتاب «طرح‌های آزمایشی در علوم کشاورزی» (دکتر سیدعلی پیغمبری) با لینک مستقیم به صفحه آغاز هر فصل:
              </p>
              <div className="space-y-3">
                {[
                  { part: 'بخش اول', startPage: 1, pages: '۱ - ۱۸', title: 'مفاهیم پایه علم آمار', desc: 'تعاریف جامعه، نمونه، آماره، متغیر تصادفی، هیستوگرام، امید ریاضی، واریانس و انحراف معیار' },
                  { part: 'بخش دوم', startPage: 19, pages: '۱۹ - ۲۶', title: 'مبانی آزمایش‌های کشاورزی', desc: 'تیمار، تکرار، واحد آزمایشی (کرت)، صحت و دقت (Accuracy vs Precision)، منابع خطای آزمایشی' },
                  { part: 'بخش سوم', startPage: 27, pages: '۲۷ - ۸۶', title: 'طرح کاملاً تصادفی (CRD)', desc: 'مدل آماری، ANOVA متعادل و نامتعادل، روش‌های مقایسه میانگین، نمونه‌برداری در کرت و کدهای SAS' },
                  { part: 'بخش چهارم', startPage: 87, pages: '۸۷ - ۱۲۴', title: 'طرح بلوک‌های کامل تصادفی (RCBD)', desc: 'بلوک‌بندی، برآورد داده گمشده یتس، کارآیی نسبی RE% نسبت به CRD، داده‌های چندمشاهده‌ای' },
                  { part: 'بخش پنجم', startPage: 125, pages: '۱۲۵ - ۱۶۴', title: 'طرح مربع لاتین (LSD)', desc: 'قرعه‌کشی دوطرفه، مدل آماری، برآورد داده گمشده در مربع لاتین، سودمندی نسبی و تکرار مربعات' },
                  { part: 'بخش ششم', startPage: 165, pages: '۱۶۵ - ۱۷۰', title: 'تبدیل داده‌ها (Data Transformations)', desc: 'تبدیل رادیکالی، لگاریتمی، زاویه‌ای (آرک‌سینوس) و معکوس جهت همگن‌سازی واریانس‌ها' },
                  { part: 'بخش هفتم', startPage: 171, pages: '۱۷۱ - ۱۹۸', title: 'مقایسه‌های ارتوگونال و روندی', desc: 'کنتراست‌های مستقل خطی، تفکیک مجموع مربعات تیمار به ۱ درجه آزادی و چندجمله‌ای‌های متعامد' },
                  { part: 'بخش هشتم', startPage: 199, pages: '۱۹۹ - ۲۶۴', title: 'آزمایش‌های فاکتوریل (Factorial)', desc: 'اثرات ساده، اصلی و متقابل، آزمایش‌های ۲ به توان n، روش یتس و برش اثرات متقابل (Slice)' },
                  { part: 'بخش نهم', startPage: 265, pages: '۲۶۵ - ۲۹۰', title: 'منحنی‌های پاسخ و رگرسیون', desc: 'برازش رگرسیون خطی و درجه دوم، آزمون عدم برازش (Lack of Fit) و تعیین دوز بهینه مصرف کود' },
                  { part: 'بخش دهم', startPage: 291, pages: '۲۹۱ - ۳۱۲', title: 'اختلاط در آزمایش‌های فاکتوریل', desc: 'اختلاط کامل و ناقص در آزمایش‌های چندعاملی جهت کنترل تغییرات داخل بلوک' },
                  { part: 'بخش یازدهم', startPage: 313, pages: '۳۱۳ - ۳۵۸', title: 'طرح کرت‌های خردشده (Split-Plot)', desc: 'کرت‌های اصلی و فرعی، خطای الف و ب، خطاهای استاندارد ۴گانه مقایسه میانگین و کدهای SAS' },
                ].map(b => (
                  <a
                    key={b.part}
                    href={getBookPageUrl(b.startPage)}
                    target="_blank"
                    rel="noreferrer"
                    className="p-3 bg-slate-50 hover:bg-emerald-50/70 dark:bg-slate-800/60 dark:hover:bg-emerald-950/30 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-white">
                        <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 rounded text-xs">{b.part}</span>
                        <span>{b.title}</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{b.desc}</p>
                    </div>
                    <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                      📖 صص {b.pages} ↗
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: کالبدشکافی شاخص‌های ANOVA */}
          {activeTab === 'anova' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-bold text-indigo-600 dark:text-indigo-400">۱. ضریب تصحیح (Correction Factor — CF)</h4>
                    <BookRefLink label="ص ۳۰" page={30} />
                  </div>
                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-indigo-100 dark:border-indigo-900/50 py-2 px-3 text-indigo-700 dark:text-indigo-300">
                    <MathFormula tex="CF = \frac{G^2}{N}" block className="text-base sm:text-lg" />
                  </div>
                  <FormulaSymbolChips symbols={[MATH_SYMBOLS.CF, MATH_SYMBOLS.G, MATH_SYMBOLS.N]} />
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    نشان‌دهنده سهم میانگین کل در مجموع مربعات ناخالص است. این مقدار از تمام مجموع مربعات ناخالص کسر می‌شود تا مجموع مربعات خالص انحرافات حول میانگین به دست آید.
                  </p>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                  <h4 className="font-bold text-emerald-600 dark:text-emerald-400">۲. ضریب تغییرات آزمایشی (Coefficient of Variation — CV%)</h4>
                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-emerald-100 dark:border-emerald-900/50 py-2 px-3 text-emerald-700 dark:text-emerald-300">
                    <MathFormula tex="CV = \frac{\sqrt{MS_E}}{\bar{y}} \times 100" block className="text-base sm:text-lg" />
                  </div>
                  <FormulaSymbolChips symbols={[MATH_SYMBOLS.CV, MATH_SYMBOLS.MS_E, MATH_SYMBOLS.y_bar]} />
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    مهم‌ترین شاخص دقت آزمایش در علوم کشاورزی:
                    <br />• <strong>زیر ۱۰٪:</strong> دقت عالی آزمایش و یکنواختی کامل
                    <br />• <strong>۱۰ تا ۲۰٪:</strong> دقت نرمال و قابل قبول مزرعه‌ای
                    <br />• <strong>بالای ۲۰٪:</strong> خطای آزمایشی بالا (نیاز به بازنگری یا تبدیل داده)
                  </p>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-bold text-amber-600 dark:text-amber-400">۳. امید ریاضی میانگین مربعات (Expected Mean Square — EMS)</h4>
                    <BookRefLink label="ص ۳۳ و ۳۱۹" page={33} />
                  </div>
                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-amber-100 dark:border-amber-900/50 py-2 px-3 text-amber-800 dark:text-amber-300">
                    <MathFormula tex="EMS_{trt} = \sigma_e^2 + r \cdot \sigma_t^2" block className="text-sm sm:text-base" />
                  </div>
                  <FormulaSymbolChips symbols={[MATH_SYMBOLS.EMS, MATH_SYMBOLS.sigma, MATH_SYMBOLS.r]} />
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    امید ریاضی نشان می‌دهد هر میانگین مربعات چه مؤلفه‌های واریانسی را تخمین می‌زند. مبنای انتخاب مخرج کسر <MathFormula tex="F" /> در تمام طرح‌ها بر اساس <MathFormula tex="EMS" /> تعیین می‌شود تا تنها اثر فرضیه مورد نظر در صورت کسر باقی بماند.
                  </p>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                  <h4 className="font-bold text-purple-600 dark:text-purple-400">۴. آزمون F (فیشر) و سطوح معنی‌داری</h4>
                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-purple-100 dark:border-purple-900/50 py-2 px-3 text-purple-700 dark:text-purple-300">
                    <MathFormula tex="F = \frac{MS_{trt}}{MS_E}" block className="text-base sm:text-lg" />
                  </div>
                  <FormulaSymbolChips symbols={[MATH_SYMBOLS.F, MATH_SYMBOLS.MS_trt, MATH_SYMBOLS.MS_E]} />
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    نسبت <MathFormula tex="F" /> محاسبه‌شده با مقادیر بحرانی جدول توزیع F در سطوح ۵٪ و ۱٪ مقایسه می‌شود:
                    <br />• اگر <MathFormula tex="F > F_{0.01}" className="font-bold text-green-700 dark:text-green-400" /> : اختلاف بسیار معنی‌دار (<code>**</code> ، p &lt; 0.01)
                    <br />• اگر <MathFormula tex="F > F_{0.05}" className="font-bold text-amber-700 dark:text-amber-400" /> : اختلاف معنی‌دار (<code>*</code> ، p &lt; 0.05)
                    <br />• اگر <MathFormula tex="F \le F_{0.05}" className="font-bold text-slate-600 dark:text-slate-300" /> : عدم تفاوت معنی‌دار (<code>ns</code>)
                  </p>
                </div>
              </div>
              <BilingualGlossaryBox
                title="📖 فرهنگ جامع مخفف‌های جدول ANOVA (فارسی و انگلیسی)"
                symbolKeys={['SOV', 'df', 'SS', 'MS', 'EMS', 'F', 'CF', 'CV', 'RE', 'y_bar', 'G', 'N']}
              />
            </div>
          )}

          {/* TAB 4: آزمون‌های مقایسه میانگین */}
          {activeTab === 'posthoc' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <p className="text-xs text-slate-500 font-bold">
                  راهنمای انتخاب آزمون مقایسه میانگین تیمارها (Post-Hoc Mean Comparisons):
                </p>
                <BookRefLink label="بخش ۳-۷ (ص ۳۵-۴۲)" page={35} />
              </div>
              <div className="space-y-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-bold text-blue-700 dark:text-blue-300">۱. آزمون چنددامنه‌ای دانکن (Duncan&apos;s Multiple Range Test — MRT)</h4>
                    <BookRefLink label="ص ۳۷" page={37} />
                  </div>
                  <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5">
                    <MathFormula tex="LSR_p = q_{\alpha_p,\, p,\, df_E} \cdot \sqrt{\frac{MS_E}{r}}" block className="text-sm sm:text-base text-blue-800 dark:text-blue-300" />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    محبوب‌ترین آزمون در مقالات کشاورزی و باغبانی. سطح معنی‌داری بر اساس فاصله میانگین‌ها (Span) تعدیل می‌شود. قدرت تفکیک بالاتری نسبت به توکی دارد و گروه‌بندی حروفی دقیقی ارائه می‌دهد.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-bold text-emerald-700 dark:text-emerald-300">۲. آزمون توکی (Tukey&apos;s Honestly Significant Difference — HSD)</h4>
                    <BookRefLink label="ص ۳۹" page={39} />
                  </div>
                  <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5">
                    <MathFormula tex="HSD = q_{\alpha,\, t,\, df_E} \cdot \sqrt{\frac{MS_E}{r}}" block className="text-sm sm:text-base text-emerald-800 dark:text-emerald-300" />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    محافظه‌کارانه‌ترین آزمون با کنترل خطای خانواده‌ای (Family-wise Error Rate). برای همه مقایسه‌ها یک تفاوت بحرانی ثابت (HSD) محاسبه می‌کند.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-bold text-amber-700 dark:text-amber-300">۳. آزمون حداقل اختلاف معنی‌دار (Least Significant Difference — LSD)</h4>
                    <BookRefLink label="ص ۳۵" page={35} />
                  </div>
                  <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5">
                    <MathFormula tex="LSD = t_{\alpha/2,\, df_E} \cdot \sqrt{\frac{2 \cdot MS_E}{r}}" block className="text-sm sm:text-base text-amber-800 dark:text-amber-300" />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    حساس‌ترین آزمون با بالاترین توان آماری (کمترین احتمال خطای نوع دوم)، اما اگر تعداد تیمارها از ۵ بیشتر باشد، ریسک خطای نوع اول افزایش می‌یابد. فقط پس از معنی‌دار شدن F مجاز است (Protected LSD).
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-bold text-indigo-700 dark:text-indigo-300">۴. آزمون استیودنت-نیومن-کولز (Student-Newman-Keuls — SNK)</h4>
                    <BookRefLink label="ص ۴۱" page={41} />
                  </div>
                  <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5">
                    <MathFormula tex="W_p = q_{\alpha,\, p,\, df_E} \cdot \sqrt{\frac{MS_E}{r}}" block className="text-sm sm:text-base text-indigo-800 dark:text-indigo-300" />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    آزمونی مرحله‌ای و دامنه‌ای با دقت مابین دانکن و توکی؛ از مقادیر بحرانی توزیع q در سطح ثابت ۵٪ متناسب با فاصله رتبه‌ای تیمارها استفاده می‌کند.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-bold text-rose-700 dark:text-rose-300">۵. آزمون دانت (Dunnett&apos;s Test — مقایسه با شاهد)</h4>
                    <BookRefLink label="ص ۴۲" page={42} />
                  </div>
                  <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5">
                    <MathFormula tex="D = d_{\alpha,\, t-1,\, df_E} \cdot \sqrt{\frac{2 \cdot MS_E}{r}}" block className="text-sm sm:text-base text-rose-800 dark:text-rose-300" />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    تنها آزمونی که منحصراً برای مقایسه تیمارها با تیمار شاهد (Control) طراحی شده است و مقایسه‌های غیرضروری بین تیمارها را انجام نمی‌دهد.
                  </p>
                </div>
              </div>
              <FormulaSymbolChips symbols={[MATH_SYMBOLS.LSR, MATH_SYMBOLS.HSD, MATH_SYMBOLS.LSD, MATH_SYMBOLS.SNK, MATH_SYMBOLS.Dunnett_D, MATH_SYMBOLS.MS_E, MATH_SYMBOLS.df_E, MATH_SYMBOLS.r]} />
            </div>
          )}

          {/* TAB 5: داده گمشده و تبدیل‌ها */}
          {activeTab === 'transforms' && (
            <div className="space-y-4">
              <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-2xl space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h4 className="font-bold text-amber-900 dark:text-amber-200 text-sm">برآورد داده گمشده با فرمول یتس و اندرسون (Missing Plot Estimation)</h4>
                  <BookRefLink label="ص ۹۳، ۱۳۲ و ۳۲۴" page={93} />
                </div>
                <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                  اگر در مزرعه بر اثر آفت، سیل یا خطای انسانی یک کرت از بین برود، مقدار آن بر اساس فرمول یتس (در RCBD و مربع لاتین) یا اندرسون (در کرت‌های خردشده) برآورد شده و پس از برآورد، ۱ درجه آزادی از خطای آزمایشی و کل کسر می‌گردد:
                </p>
                <div className="grid grid-cols-1 gap-2.5">
                  <div className="bg-white dark:bg-slate-900/80 p-3 rounded-xl border border-amber-200/80 dark:border-amber-800/60 space-y-1">
                    <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300">۱. طرح بلوک‌های کامل تصادفی (RCBD):</div>
                    <MathFormula tex="Y = \frac{r \cdot B + t \cdot T - G'}{(r - 1)(t - 1)}" block className="text-sm sm:text-base text-slate-900 dark:text-white" />
                  </div>
                  <div className="bg-white dark:bg-slate-900/80 p-3 rounded-xl border border-amber-200/80 dark:border-amber-800/60 space-y-1">
                    <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300">۲. طرح مربع لاتین (LSD):</div>
                    <MathFormula tex="Y = \frac{r(R + C + T) - 2G'}{(r - 1)(r - 2)}" block className="text-sm sm:text-base text-slate-900 dark:text-white" />
                  </div>
                  <div className="bg-white dark:bg-slate-900/80 p-3 rounded-xl border border-amber-200/80 dark:border-amber-800/60 space-y-1">
                    <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300">۳. طرح کرت‌های خردشده (Split-Plot — فرمول اندرسون):</div>
                    <MathFormula tex="Y = \frac{r \cdot W + b \cdot (AB)_{ij} - A_i}{(r - 1)(b - 1)}" block className="text-sm sm:text-base text-slate-900 dark:text-white" />
                  </div>
                </div>
                <FormulaSymbolChips
                  symbols={[
                    MATH_SYMBOLS.Y_miss,
                    MATH_SYMBOLS.r,
                    MATH_SYMBOLS.t,
                    MATH_SYMBOLS.b,
                    MATH_SYMBOLS.B_miss,
                    MATH_SYMBOLS.T_miss,
                    MATH_SYMBOLS.R_miss,
                    MATH_SYMBOLS.C_miss,
                    MATH_SYMBOLS.W_miss,
                    MATH_SYMBOLS.G_prime,
                  ]}
                />
              </div>

              <div className="space-y-2.5 pt-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h4 className="font-bold text-slate-800 dark:text-white text-xs sm:text-sm">تبدیل‌های داده‌ها (Data Transformations) در صورت عدم نرمالی یا ناهمگنی واریانس:</h4>
                  <BookRefLink label="بخش ششم (ص ۱۶۵)" page={165} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-emerald-600 dark:text-emerald-400">تبدیل رادیکالی (Square Root):</strong>
                      <MathFormula tex="Y' = \sqrt{Y + 0.5}" className="text-emerald-700 dark:text-emerald-300 font-bold" />
                    </div>
                    <p className="text-slate-500 dark:text-slate-400">برای داده‌های شمارشی با توزیع پواسون (تعداد علف‌های هرز، آفت در بوته، تعداد کرت‌های سبز شده).</p>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-blue-600 dark:text-blue-400">تبدیل لگاریتمی (Logarithmic):</strong>
                      <MathFormula tex="Y' = \log_{10}(Y + 1)" className="text-blue-700 dark:text-blue-300 font-bold" />
                    </div>
                    <p className="text-slate-500 dark:text-slate-400">وقتی انحراف معیار متناسب با میانگین است و داده‌ها چولگی مثبت دارند.</p>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-purple-600 dark:text-purple-400">تبدیل زاویه‌ای (Arcsine / Angular):</strong>
                      <MathFormula tex="Y' = \arcsin\sqrt{p}" className="text-purple-700 dark:text-purple-300 font-bold" />
                    </div>
                    <p className="text-slate-500 dark:text-slate-400">برای درصدها و نسبت‌ها با توزیع دوجمله‌ای (درصد جوانه‌زنی، درصد سن‌زدگی).</p>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-amber-600 dark:text-amber-400">تبدیل معکوس (Reciprocal):</strong>
                      <MathFormula tex="Y' = \frac{1}{Y}" className="text-amber-700 dark:text-amber-300 font-bold" />
                    </div>
                    <p className="text-slate-500 dark:text-slate-400">وقتی واریانس متناسب با توان چهارم میانگین است یا برای زمان وقوع پدیده (روز تا گلدهی).</p>
                  </div>
                </div>
                <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 mt-2">
                  <strong>⚖️ آزمون همگنی واریانس بارتلت (Bartlett&apos;s <MathFormula tex="\chi^2" /> Test):</strong> پیش از تفسیر قطعی ANOVA، یکنواختی واریانس تیمارها با آماره کای‌دو (<MathFormula tex="\chi^2" />) در تب «آمار توصیفی» به‌صورت خودکار بررسی می‌شود تا در صورت ناهمگنی، تبدیل مناسب انتخاب گردد.
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: راهنمای نرم‌افزارهای آماری */}
          {activeTab === 'software' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <p className="text-xs text-slate-500 leading-relaxed">
                  {showBookRef
                    ? 'دکتر سیدعلی پیغمبری در انتهای هر بخش از کتاب، برنامهٔ رسمی اجرای مثال‌های آن فصل را با نرم‌افزار SAS ارائه کرده‌اند. سامانه SmartAgri کدهای معادل را برای تمام طرح‌ها به صورت زنده ایجاد می‌کند:'
                    : 'سامانه SmartAgri برای تمام طرح‌های آزمایشی، کدهای استاندارد و قابل اجرای نرم‌افزارهای SAS (PROC GLM)، R (پکیج agricolae)، SPSS و MSTAT-C را به صورت زنده تولید می‌کند:'}
                </p>
                <BookRefLink label="کدهای SAS فصول کتاب" page={53} />
              </div>
              <div className="space-y-3 font-mono text-xs">
                <div className="p-3.5 bg-slate-900 text-slate-200 rounded-xl border border-slate-800 space-y-1">
                  <div className="text-blue-400 font-bold font-sans">۱. ساختار اصلی برنامه SAS (PROC GLM):</div>
                  <pre className="text-emerald-400 overflow-x-auto" dir="ltr">
{`DATA EXPERIMENT;
  INPUT rep trt $ yield;
  CARDS;
  ... داده‌ها ...
  ;
PROC GLM DATA=EXPERIMENT;
  CLASS rep trt;
  MODEL yield = rep trt;
  MEANS trt / DUNCAN TUKEY LSD LINES;
RUN;`}
                  </pre>
                </div>

                <div className="p-3.5 bg-slate-900 text-slate-200 rounded-xl border border-slate-800 space-y-1">
                  <div className="text-indigo-400 font-bold font-sans">۲. معادل در زبان برنامه‌نویسی R (پکیج agricolae):</div>
                  <pre className="text-indigo-300 overflow-x-auto" dir="ltr">
{`library(agricolae)
model <- aov(yield ~ rep + trt, data=mydata)
summary(model)
duncan.test(model, "trt", alpha=0.05, console=TRUE)`}
                  </pre>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs text-slate-500">
          <span>
            {showBookRef
              ? 'کتاب «طرح‌های آزمایشی در علوم کشاورزی» — انتشارات دانشگاه تهران'
              : 'SmartAgri Analyze — راهنمای علمی طرح‌های آزمایشی کشاورزی'}
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 dark:bg-white text-white dark:text-slate-900 rounded-xl font-bold transition-all hover:scale-105"
          >
            بستن راهنما
          </button>
        </div>

      </div>
    </div>
  );
};
