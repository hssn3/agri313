# AGENTS.md — راهنمای مهندسی و مرجع آماری SmartAgri Analyze (`public_html/agri`)

این سند مرجع رسمی برای تمام **هوش مصنوعی‌ها و مهندسان آینده** است که روی سامانه **SmartAgri Analyze v2.0.0** (مسیر `/agri`) کار می‌کنند.

---

## ۱. هویت پروژه و منبع علمی مرجع

- **نام سامانه:** SmartAgri Analyze — پلتفرم تحلیل آماری و آموزش طرح‌های آزمایشی در علوم کشاورزی
- **منبع علمی مصوب:** کتاب **«طرح‌های آزمایشی در علوم کشاورزی»** تألیف **دکتر سیدعلی پیغمبری** (استاد دانشگاه تهران)، چاپ پنجم با تجدیدنظر و اضافات، انتشارات دانشگاه تهران، ۱۳۹۵ (۴۲۲ صفحه؛ نسخه دیجیتال کامل در `کتاب منبع/assets/js/book-data.js`).
- **استاندارد علمی روز:** تطبیق کامل با Gomez & Gomez (1984)، Steel & Torrie (1981)، Cochran & Cox (1957)، Montgomery، SAS `PROC GLM` و پکیج R `agricolae`.
- **بانک دانش شاخه‌ای کتاب:** پیش از هرگونه تغییر در موتور آماری یا رابط آموزشی، شاخه‌های زیر را در `docs/book-knowledge/` مطالعه کنید:
  1. `docs/book-knowledge/README.md` — نقشه جامع درختی ۱۱ بخش کتاب + پیوند به کدها
  2. `docs/book-knowledge/01-foundations-and-distributions.md` — بخش ۱ و ۲ (آمار پایه، توزیع‌های $Z, t, \chi^2, F$، اصول فیشر، CV)
  3. `docs/book-knowledge/02-basic-designs-crd-rcbd-lsd.md` — بخش ۳، ۴ و ۵ (CRD متعادل/نامتعادل/چندمشاهدهای، RCBD، مربع لاتین، یتس، RE%)
  4. `docs/book-knowledge/03-mean-comparisons-and-contrasts.md` — بخش ۳-۷ و ۷ (LSD، دانکن، توکی، SNK، دانت، کنتراست‌های متعامد)
  5. `docs/book-knowledge/04-transformations-and-assumptions.md` — بخش ۶ (پیش‌فرض‌های ANOVA، تبدیل‌های جذری/لگاریتمی/زاویه‌ای/معکوس، کدگذاری)
  6. `docs/book-knowledge/05-factorial-and-confounding.md` — بخش ۸ و ۱۰ (فاکتوریل $2^n$ و غیر $2^n$، برش اثر متقابل، نماد نقطه‌ای، اختلاط کامل و ناقص)
  7. `docs/book-knowledge/06-response-curves-and-polynomials.md` — بخش ۹ (منحنی‌های پاسخ، چندجمله‌ای‌های متعامد فیشر-یتس، رگرسیون درجه ۲ و نقطه بهینه)
  8. `docs/book-knowledge/07-split-plot-and-advanced.md` — بخش ۱۱ و مباحث تکمیلی (کرت‌های خردشده با ۳ طرح پایه، ۴ خطای استاندارد، اندرسون/واتسون، تفکیک $RB$)
  9. `docs/book-knowledge/08-worked-examples-and-tables-index.md` — بانک کامل مثال‌های حل‌شده کتاب با اعداد تحلیلی دقیق و یادداشت خطاهای چاپی کتاب

---

## ۲. معماری فنی پروژه

```text
public_html/agri/
├── server.cjs                    # نقطه شروع CloudLinux Passenger (BASE_PATH=/agri)
├── .htaccess                     # تنظیمات Passenger + مسدودسازی دسترسی مستقیم به سورس و docs/data
├── server/                       # بک‌اند Express (TypeScript -> dist-server/)
│   ├── index.ts                  # مسیریابی API، سرو کردن /book و SPA از dist/
│   ├── middleware/auth.ts        # احراز هویت دانشجویی و حالت دسترسی آزاد پنل مدیریت
│   ├── store/db.ts               # ذخیره اتمی JSON در data/store.json
│   └── routes/
│       ├── analysis.ts           # پارس CSV استاندارد RFC 4180
│       ├── export.ts             # تولید Excel جامع (ANOVA + PostHoc + Slices + Regression) و فایل‌های نمونه
│       ├── auth.ts               # ثبت‌نام، ورود، کیف‌پول توکن، مصرف توکن
│       └── admin.ts              # مدیریت کاربران، کدهای لایسنس و تنظیمات
├── src/                          # فرانت‌اند React + TypeScript + Tailwind (Vite -> dist/)
│   ├── engine/
│   │   ├── distributions.ts      # توزیع‌های دقیق F, t, χ² (Chi-Square), Normal, Studentized Range (q), Dunnett (t')
│   │   ├── statsEngine.ts        # موتور اصلی ANOVA (۵ طرح + چندمشاهدهای Subsampling)، آزمون بارتلت، Post-Hoc (۵ روش)، کنتراست، برش، منحنی پاسخ، SAS/R
│   │   ├── interpreter.ts        # مفسر فارسی rule-based برای گزارش نهایی
│   │   └── tutor.ts              # گزارش آموزشی گام‌به‌گام با فرمول‌های عددی و هشدارها
│   ├── services/
│   │   ├── localEngine.ts        # ارکستراتور اجرای کامل تحلیل در مرورگر
│   │   ├── sampleData.ts         # داده‌های نمونه مستخرج از مثال‌های کتاب
│   │   ├── analysisService.ts    # فراخوانی CSV و Excel از سرور
│   │   ├── authStore.ts          # مدیریت نشست کاربر
│   │   └── historyStore.ts       # تاریخچه پروژه‌ها در localStorage
│   ├── pages/                    # AnalysisPage, AdminPage
│   └── components/               # DataEntryForm, DataTable, AnovaTable, MeanComparisonTable, ContrastsPanel, Visualizations, SoftwareCodePanel, FinalReport, TutorPanel
└── tests/                        # تست‌های خودکار کامل
    ├── engine.test.ts            # ۲۷ تست هسته آماری در برابر محاسبات مستقل
    ├── peighambari_book.test.ts  # تست‌های تطبیق دقیق با مثال‌های کتاب دکتر پیغمبری
    ├── science.test.ts           # اتحادهای ریاضی و شبیه‌سازی مونت‌کارلو FWER و Type-I Error
    ├── tutor.test.ts             # اعتبارسنجی خوانایی و صحت عددی گزارش آموزشی
    ├── comprehensive.test.ts     # تست‌های عملی جامع (پروژه‌های نمونه چندصفته، دانت دقیق، یتس در ۳ طرح، RE% لاتین، فاکتوریل CRD/RCBD، SAS/R)
    └── api.test.mjs              # تست یکپارچه Express (health, CSV, Excel, open/token mode, vouchers)
```

---

## ۳. قوانین طلایی آماری برای توسعه و نگهداری

1. **بستار مجموع مربعات (SS Closure):** در هر ۵ طرح آزمایشی، جمع $SS$ تمام منابع تغییر (جز ردیف کل) باید تا دقت $10^{-3}$ برابر $SS_{Total}$ باشد.
2. **مقادیر بحرانی دقیق (نه جدول ناقص):** تمام مقادیر $F, t, q, t'_{Dunnett}$ باید از توابع عددی `src/engine/distributions.ts` با کران بالای پویا محاسبه شوند تا حتی در $df=1$ یا $k>10$ خطای سقف نداشته باشند.
3. **حروف گروه‌بندی (CLD):** فقط از الگوریتم کلیک ماکسیمال (Bron–Kerbosch) استفاده شود؛ هیچ جفت معنی‌داری نباید حرف مشترک داشته باشد و هر جفت غیرمعنی‌دار باید حداقل یک حرف مشترک داشته باشد.
4. **طرح‌های نامتعادل و داده گمشده:**
   - در **CRD نامتعادل**، خطای استاندارد تفاوت دو تیمار $i, j$ همیشه با میانگین هارمونیک تکرارهای واقعی همان دو تیمار محاسبه شود: $S_{\bar{d}} = \sqrt{MS_E \left(\frac{1}{r_i} + \frac{1}{r_j}\right)}$.
   - در **RCBD**، **مربع لاتین (LSD)** و **کرت‌های خردشده (Split-Plot)**، دقیقاً ۱ داده گمشده در هر صفت با فرمول یتس/اندرسون برآورد می‌شود، ۱ درجه آزادی از خطا (یا خطای ب در کرت خردشده) و کل کسر می‌گردد و مقدار برآوردی در محاسبه میانگین تیمار لحاظ می‌شود.
5. **کارآیی نسبی مربع لاتین (`RE%`):**
   - وقتی **ردیف‌ها** بلوک فرض شوند (ستون حذف شود): $MS_{E(RB)} = \frac{MS_C + (r-1)MS_{E(LS)}}{r}$ ضرب در ضریب فیشر $\frac{(n_1+1)(n_2+3)}{(n_1+3)(n_2+1)}$.
   - وقتی **ستون‌ها** بلوک فرض شوند (ردیف حذف شود): $MS_{E(RB)} = \frac{MS_R + (r-1)MS_{E(LS)}}{r}$ ضرب در ضریب فیشر.
   - نسبت به **CRD**: $RE_{CRD} = \frac{MS_R + MS_C + (r-1)MS_{E(LS)}}{(r+1)MS_{E(LS)}} \times 100$.
6. **آزمون دانت (Dunnett):** از توزیع دقیق دانت دوطرفه (`dunnettCritical`) استفاده شود، نه تقریب بونفرونی!
7. **آزمایش فاکتوریل:** هر دو طرح پایه `RCBD` (پیش‌فرض، تفکیک بلوک) و `CRD` (تلفیق خطا درون تیمارها، مانند مثال ۲-۸ کتاب) پشتیبانی می‌شوند.
8. **کدهای خروجی SAS و R:** کد تولیدشده برای هر ۵ طرح باید **کاملاً خوداجرا** باشد (تعریف کامل `data.frame` در R برای همه طرح‌ها + محاسبه صحیح Model F و خطای ب در شبیه‌سازی خروجی SAS).
9. **بیلد و تست در محیط CloudLinux LVE:** همیشه از `UV_THREADPOOL_SIZE=1` و `--v8-pool-size=1` (از طریق اسکریپت‌های `npm run build:all` و `npm run test:all`) استفاده کنید و پس از تغییر، فایل‌های `.bak.*` اضافی باقی نگذارید.
