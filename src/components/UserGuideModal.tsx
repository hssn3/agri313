import React, { useState } from 'react';
import { BOOK_URL } from '../services/apiBase';
import { useBookRef } from '../contexts/BookRefContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  trialTokens: number;
  onOpenAuth: () => void;
  onOpenScientificGuide: () => void;
}

type HelpTab = 'quickstart' | 'data' | 'tokens' | 'outputs';

export const UserGuideModal: React.FC<Props> = ({
  isOpen,
  onClose,
  trialTokens,
  onOpenAuth,
  onOpenScientificGuide,
}) => {
  const { showBookRef } = useBookRef();
  const [activeTab, setActiveTab] = useState<HelpTab>('quickstart');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-700 via-indigo-700 to-teal-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-3xl p-2 bg-white/10 rounded-2xl">📘</span>
            <div>
              <h2 className="text-lg sm:text-xl font-black">راهنمای گام‌به‌گام استفاده از سامانه</h2>
              <p className="text-xs text-blue-100 mt-0.5">
                از ثبت داده‌های مزرعه و آزمایشگاه تا دریافت جدول ANOVA، کدهای SAS/R و خروجی اکسل پایان‌نامه
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-lg leading-none transition-colors"
            aria-label="بستن راهنما"
          >
            ✕
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 p-2 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 overflow-x-auto text-xs font-bold">
          {[
            { id: 'quickstart', label: '🚀 شروع سریع (۴ گام)' },
            { id: 'data', label: '📊 ورود داده و فایل CSV' },
            { id: 'tokens', label: '🎟️ حساب کاربری و توکن‌ها' },
            { id: 'outputs', label: '📄 خروجی پایان‌نامه و مقاله' },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as HelpTab)}
              className={`px-4 py-2.5 rounded-xl whitespace-nowrap transition-all ${
                activeTab === t.id
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm border border-slate-200 dark:border-slate-700'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-700/60'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {activeTab === 'quickstart' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  {
                    step: 'گام ۱',
                    title: 'انتخاب طرح آزمایشی مناسب',
                    desc: 'از صفحه اصلی یکی از ۵ طرح استاندارد (CRD، RCBD، مربع لاتین، فاکتوریل یا کرت‌های خردشده) را انتخاب کنید. اگر مطمئن نیستید کدام طرح برای آزمایش شما مناسب است، از «راهنمای جامع علمی» کمک بگیرید.',
                  },
                  {
                    step: 'گام ۲',
                    title: 'تنظیم تیمارها، تکرارها و صفات',
                    desc: 'تعداد تیمارها، تکرارها (بلوک‌ها) و نام صفات اندازه‌گیری‌شده (مثل عملکرد دانه، ارتفاع بوته، وزن هزار دانه) را مشخص کنید. می‌توانید چند صفت را هم‌زمان اضافه نمایید.',
                  },
                  {
                    step: 'گام ۳',
                    title: 'ورود داده‌ها یا بارگذاری فایل CSV',
                    desc: 'اعداد آزمایش خود را مستقیماً در جدول تایپ کنید، از اکسل کپی/پیست نمایید یا فایل CSV آماده خود را بارگذاری کنید. برای آشنایی با محیط برنامه، با یک کلیک داده‌های نمونه استاندارد را رایگان اجرا کنید.',
                  },
                  {
                    step: 'گام ۴',
                    title: 'مشاهده ANOVA، مقایسه میانگین و خروجی',
                    desc: 'در کمتر از یک ثانیه جدول تجزیه واریانس، مقایسه میانگین (دانکن، توکی، LSD، SNK، دانت)، نمودارها، کدهای آماده SAS و R، تفسیر علمی فارسی و فایل اکسل چندبرگی را دریافت کنید.',
                  },
                ].map(item => (
                  <div
                    key={item.step}
                    className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-blue-600 text-white text-xs font-black">
                        {item.step}
                      </span>
                      <h3 className="font-black text-slate-800 dark:text-white text-sm">{item.title}</h3>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="text-xs text-emerald-900 dark:text-emerald-200">
                  <strong>نکته کاربردی:</strong> تمام محاسبات آماری مستقیماً در مرورگر شما انجام می‌شود و داده‌های پژوهشی شما محرمانه باقی می‌مانند.
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenScientificGuide();
                  }}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold whitespace-nowrap"
                >
                  🎓 مشاهده راهنمای انتخاب طرح
                </button>
              </div>
            </div>
          )}

          {activeTab === 'data' && (
            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2">
                <h3 className="font-black text-slate-800 dark:text-white text-sm">
                  ساختار ستون‌ها در فایل CSV برای هر طرح
                </h3>
                <p className="text-slate-600 dark:text-slate-300">
                  در مرحله تنظیمات طرح می‌توانید روی دکمه <strong>«📥 دانلود نمونه اکسل»</strong> کلیک کنید تا فایل الگوی همان طرح را دریافت نمایید. برای بارگذاری مستقیم در جدول، فایل را در اکسل با فرمت <code className="font-mono bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded">CSV UTF-8</code> ذخیره کنید:
                </p>
                <ul className="list-disc list-inside space-y-1.5 text-slate-600 dark:text-slate-300 pt-1">
                  <li><strong>طرح کاملاً تصادفی (CRD) و بلوک‌های کامل تصادفی (RCBD):</strong> ستون‌های <code className="font-mono">rep</code> (شماره تکرار/بلوک)، <code className="font-mono">treatment</code> (نام تیمار)، ستون اختیاری <code className="font-mono">sample</code> (در طرح‌های چندمشاهده‌ای) و ستون‌های صفات (مثل <code className="font-mono">Yield</code>).</li>
                  <li><strong>طرح مربع لاتین (LSD):</strong> ستون‌های <code className="font-mono">row</code> (ردیف)، <code className="font-mono">col</code> (ستون)، <code className="font-mono">treatment</code>، ستون اختیاری <code className="font-mono">sample</code> و ستون‌های صفات.</li>
                  <li><strong>طرح فاکتوریل و کرت‌های خردشده (Split-Plot):</strong> ستون‌های <code className="font-mono">rep</code>، <code className="font-mono">factorA</code>، <code className="font-mono">factorB</code>، <code className="font-mono">treatment</code> و ستون‌های صفات.</li>
                </ul>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-1.5 text-amber-900 dark:text-amber-200">
                <h4 className="font-black text-sm">مدیریت داده گمشده، پیش‌فرض‌ها و تبدیل داده‌ها</h4>
                <p>
                  • در طرح‌های <strong>RCBD، مربع لاتین (LSD) و کرت‌های خردشده (Split-Plot)</strong> اگر یک مشاهده از دست رفته باشد، سلول مربوطه را خالی بگذارید؛ سامانه به‌صورت خودکار مقدار آن را با <strong>فرمول یتس / اندرسون</strong> برآورد کرده و ۱ درجه آزادی از خطا و کل کسر می‌کند.
                </p>
                <p>
                  • اگر آزمون نرمالیته <strong>Shapiro-Wilk</strong> یا آزمون همگنی واریانس <strong>بارتلت (Bartlett)</strong> نقض پیش‌فرض‌های ANOVA را نشان داد، در تب «آمار توصیفی» می‌توانید با یک کلیک تبدیل‌های لگاریتمی، رادیکالی، زاویه‌ای (آرک‌سینوس) یا معکوس را اعمال کنید.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'tokens' && (
            <div className="space-y-4 text-xs">
              <div className="p-5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 space-y-3">
                <h3 className="font-black text-indigo-900 dark:text-indigo-200 text-sm">
                  نحوه کارکرد اشتراک و توکن‌های تحلیل
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-indigo-100 dark:border-indigo-900">
                    <p className="font-black text-emerald-600 dark:text-emerald-400 mb-1">✅ امکانات کاملاً رایگان</p>
                    <ul className="list-disc list-inside space-y-1 text-slate-600 dark:text-slate-300">
                      <li>اجرای فوری داده‌های نمونه استاندارد با ۱ کلیک</li>
                      {showBookRef && <li>مطالعه و جستجو در نسخه دیجیتال ۴۲۲ صفحه‌ای کتاب مرجع</li>}
                      <li>استفاده از راهنمای انتخاب طرح و کالبدشکافی فرمول‌ها</li>
                      <li>مشاهده تاریخچه پروژه‌های ذخیره‌شده در مرورگر</li>
                    </ul>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-indigo-100 dark:border-indigo-900">
                    <p className="font-black text-blue-600 dark:text-blue-400 mb-1">🎟️ موارد نیازمند توکن</p>
                    <ul className="list-disc list-inside space-y-1 text-slate-600 dark:text-slate-300">
                      <li><strong>تحلیل داده‌های اختصاصی شما:</strong> مصرف ۱ توکن به ازای هر بار اجرای تحلیل روی داده‌های واردشده</li>
                      <li><strong>خروجی اکسل پایان‌نامه (.xlsx):</strong> مصرف ۱ توکن به ازای دریافت فایل اکسل چندبرگی کامل</li>
                      <li>با ثبت‌نام رایگان، <strong>{trialTokens} توکن هدیه</strong> دریافت می‌کنید</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <p className="font-black text-slate-800 dark:text-white text-sm">کد اشتراک یا توکن دارید؟</p>
                  <p className="text-slate-500 mt-0.5">
                    کد لایسنس خود را (به شکل <span className="font-mono" dir="ltr">AGRI-XXXX-XXXX</span>) در پنجره حساب کاربری وارد کنید تا موجودی شما فوراً شارژ شود.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAuth();
                  }}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black whitespace-nowrap"
                >
                  🎟️ ورود / فعال‌سازی کد توکن
                </button>
              </div>
            </div>
          )}

          {activeTab === 'outputs' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    title: '📋 آمار توصیفی، نرمالیته و بارتلت',
                    desc: 'محاسبه میانگین، انحراف معیار، واریانس، چولگی، کشیدگی، آزمون نرمالیته Shapiro-Wilk و آزمون همگنی واریانس بارتلت (χ²) به همراه ابزار تبدیل داده.',
                  },
                  {
                    title: '📊 جدول ANOVA و گام‌های محاسبه دستی',
                    desc: 'ارائه جدول استاندارد تجزیه واریانس (از جمله چندمشاهده‌ای) با امید ریاضی (EMS)، مقادیر بحرانی ۵٪ و ۱٪، کارآیی نسبی (RE%) و فرمول‌های جای‌گذاری‌شده برای ارائه کلاسی و دفاع.',
                  },
                  {
                    title: '🏆 مقایسه میانگین با حروف گروه‌بندی',
                    desc: 'اجرای آزمون‌های دانکن، توکی (HSD)، LSD، SNK و دانت (مقایسه با شاهد) با حروف گروه‌بندی استاندارد.',
                  },
                  {
                    title: '💻 کدهای آماده SAS، R، SPSS و MSTAT-C',
                    desc: 'تولید اسکریپت کامل و قابل اجرا همراه با شبیه‌سازی خروجی سیستم SAS (PROC GLM) برای پیوست پایان‌نامه.',
                  },
                  {
                    title: '📈 نمودارها، برش اثر متقابل و منحنی پاسخ',
                    desc: 'رسم نمودار میله‌ای مقایسه میانگین‌ها با حروف گروه‌بندی، برش اثرات ساده، ماتریس همبستگی پیرسون، رگرسیون خطی و منحنی پاسخ درجه دوم با نقطه بهینه.',
                  },
                  {
                    title: '📄 گزارش نهایی و خروجی Excel چندبرگی',
                    desc: 'تولید متن تفسیر علمی آماده برای فصل نتایج و بحث پایان‌نامه همراه با خروجی اکسل کامل (تا ۵ شیت) و نسخه چاپی PDF.',
                  },
                ].map(card => (
                  <div
                    key={card.title}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1"
                  >
                    <h4 className="font-black text-slate-800 dark:text-white text-sm">{card.title}</h4>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{card.desc}</p>
                  </div>
                ))}
              </div>

              {showBookRef && (
                <div className="text-center pt-1">
                  <a
                    href={BOOK_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 font-bold"
                  >
                    📖 باز کردن متن کامل کتاب مرجع دکتر سیدعلی پیغمبری
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
