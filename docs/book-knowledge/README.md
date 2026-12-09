# 📚 پایگاه دانش شاخه‌ای کتاب «طرح‌های آزمایشی در علوم کشاورزی»

**نویسنده:** دکتر سیدعلی پیغمبری (استاد دانشگاه تهران)  
**ناشر:** مؤسسه انتشارات دانشگاه تهران — چاپ پنجم (با تجدیدنظر و اضافات)، ۱۳۹۵ — ۴۲۲ صفحه  
**فایل منبع دیجیتال در پروژه:** `کتاب منبع/assets/js/book-data.js` و اسکن‌های صفحات در `کتاب منبع/assets/img/pages/`

---

## نقشه درختی دانش (Knowledge Tree)

```text
docs/book-knowledge/
├── README.md                                  ← فهرست اصلی و نگاشت فصل‌ها به ماژول‌های کد
├── 01-foundations-and-distributions.md        ← بخش ۱ (ص ۱–۱۸) + بخش ۲ (ص ۱۹–۲۶)
│   ├── تعاریف پایه: جامعه، نمونه، آماره، پارامتر، متغیر
│   ├── توزیع‌ها: دوجمله‌ای، پواسون، نرمال (Z)، t-استیودنت (۴ حالت)، χ²، F
│   └── اصول فیشر (تصادفی‌سازی، تکرار، کنترل موضعی)، صحت و دقت، CV%
│
├── 02-basic-designs-crd-rcbd-lsd.md           ← بخش ۳ (ص ۲۷–۶۵) + بخش ۴ (ص ۸۷–۱۱۵) + بخش ۵ (ص ۱۲۵–۱۵۵)
│   ├── بخش ۳: طرح کاملاً تصادفی (CRD) — متعادل، نامتعادل، چندمشاهدهای (Subsampling)
│   ├── بخش ۴: طرح بلوک‌های کامل تصادفی (RCBD) — یتس (۱ و چند داده گمشده)، کوکران-کاکس، تکرار مؤثر، RE%
│   └── بخش ۵: طرح مربع لاتین (LSD) — استانداردسازی، یتس، تکرار مؤثر، RE% سه‌گانه، تکرار و ادغام مربعات
│
├── 03-mean-comparisons-and-contrasts.md       ← بخش ۳-۷ (ص ۳۵–۴۲) + بخش ۷ (ص ۱۷۱–۱۹۸)
│   ├── آزمون‌های دو‌به‌دو: LSD، دانکن (SSR/LSR)، توکی (HSD)، SNK، دانت (با شاهد)
│   ├── مقایسه قدرت و نرخ خطای نوع اول و دوم آزمون‌ها
│   └── مقایسه‌های گروهی متعامد (Orthogonal Contrasts) و غیرمتعامد، حالت متعادل و نامتعادل
│
├── 04-transformations-and-assumptions.md      ← بخش ۶ (ص ۱۶۵–۱۷۰) + کدگذاری (ص ۱۷۵)
│   ├── ۵ پیش‌فرض اصلی تجزیه واریانس (ANOVA)
│   ├── تبدیل جذری (پواسون / شمارش)، لگاریتمی (ضرب‌پذیر / CV ثابت)، زاویه‌ای (درصد دوجمله‌ای)، معکوس
│   └── قوانین کدگذاری (Coding) و دکد کردن (Decoding) و اثر آن بر میانگین، واریانس، F و CV
│
├── 05-factorial-and-confounding.md            ← بخش ۸ (ص ۱۹۹–۲۶۴) + بخش ۱۰ (ص ۲۹۱–۳۱۲)
│   ├── آزمایش‌های فاکتوریل 2^n و غیر 2^n در طرح‌های پایه CRD، RCBD و LSD
│   ├── اثرات ساده، اصلی، متقابل، تجزیه اضافی (Interaction Slice) و خطای استاندارد مقایسه میانگین
│   ├── روش فرمول‌نویسی نقطه‌ای (Dot Notation) از روی درجات آزادی
│   └── اختلاط کامل (Complete Confounding) و اختلاط ناقص (Partial Confounding)
│
├── 06-response-curves-and-polynomials.md      ← بخش ۹ (ص ۲۶۵–۲۹۰)
│   ├── ضرایب چندجمله‌ای متعامد فیشر-یتس (جدول ۱-۹ برای ۲ تا ۵ سطح + ۶ تا ۱۰ سطح)
│   ├── تفکیک SS به اجزای خطی، درجه دوم، درجه سوم، درجه چهارم و انحراف از رگرسیون
│   └── منحنی پاسخ در فاکتوریل و تفکیک اثر متقابل (SlDl, SlDq, SqDl, SqDq) و نقطه بهینه
│
├── 07-split-plot-and-advanced.md              ← بخش ۱۱ (ص ۳۱۳–۳۵۸) + سؤالات تکمیلی (ص ۳۴۷–۳۵۸)
│   ├── طرح کرت‌های خردشده (Split-Plot) بر پایه CRD، RCBD و LSD
│   ├── خطای الف E(a) و خطای ب E(b)، حالت MS_Eb > MS_Ea و تفکیک RB
│   ├── چهار خطای استاندارد مقایسه میانگین (بخش ۱۱-۶) + فرمول t* ترکیبی کوکران-کاکس
│   ├── برآورد داده گمشده اندرسون و ضریب واتسون (بخش ۱۱-۷)
│   └── ارجاع سریع به طرح‌های تکمیلی (اسپلیت-اسپلیت، اسپلیت-بلوک، لاتیس، تجزیه مرکب، بارتلت)
│
└── 08-worked-examples-and-tables-index.md     ← بانک داده‌های دقیق تمام مثال‌های کتاب + جداول پیوست (ص ۳۵۹–۴۰۶)
    ├── داده‌ها و اعداد تحلیلی دقیق همه مثال‌های حل‌شده کتاب
    ├── فهرست خطاهای چاپی/گردکردن موجود در متن چاپی کتاب در برابر محاسبه دقیق رایانه‌ای
    └── نگاشت کامل جداول آماری پیوست کتاب (جداول ۱ تا ۱۱) به توابع distributions.ts
```

---

## نگاشت مستقیم فصول کتاب به فایل‌های پروژه SmartAgri

| بخش کتاب | موضوع | فایل پیاده‌سازی در پروژه | تست‌های اعتبارسنجی |
|---|---|---|---|
| بخش ۱ | توزیع‌های نرمال، $t$، $\chi^2$، $F$ | `src/engine/distributions.ts` | `tests/engine.test.ts`, `tests/science.test.ts` |
| بخش ۲ | اصول آزمایش، خطای آزمایشی، $CV\%$ | `src/engine/statsEngine.ts`, `src/engine/tutor.ts` | `tests/tutor.test.ts` |
| بخش ۳ | CRD متعادل و نامتعادل + ۵ آزمون مقایسه میانگین | `StatsEngine.crdAnova`, `StatsEngine.postHoc` | `tests/peighambari_book.test.ts`, `tests/comprehensive.test.ts` |
| بخش ۴ | RCBD، فرمول یتس، سودمندی نسبی $RE\%$ | `StatsEngine.rcbdAnova` | `tests/peighambari_book.test.ts`, `tests/engine.test.ts` |
| بخش ۵ | مربع لاتین (LSD)، یتس، $RE\%$ سه‌گانه | `StatsEngine.lsdAnova` | `tests/peighambari_book.test.ts`, `tests/comprehensive.test.ts` |
| بخش ۶ | تبدیل‌های جذری، لگاریتمی، زاویه‌ای، معکوس | `StatsEngine.transformData`, `DescriptiveStats.tsx` | `tests/engine.test.ts`, `tests/comprehensive.test.ts` |
| بخش ۷ | مقایسه‌های گروهی متعامد و غیرمتعامد | `StatsEngine.calculateContrasts`, `ContrastsPanel.tsx` | `tests/peighambari_book.test.ts`, `tests/comprehensive.test.ts` |
| بخش ۸ | فاکتوریل (CRD و RCBD) و برش اثر متقابل | `StatsEngine.factorialAnova`, `calculateInteractionSlices` | `tests/peighambari_book.test.ts`, `tests/comprehensive.test.ts` |
| بخش ۹ | منحنی‌های پاسخ خطی و درجه دوم + چندجمله‌ای متعامد | `StatsEngine.polynomialResponse`, `ContrastsPanel.tsx`, `Visualizations.tsx` | `tests/comprehensive.test.ts` |
| بخش ۱۰ | اختلاط کامل و ناقص (مرجع آموزشی) | `ComprehensiveBookGuide.tsx`, `docs/book-knowledge/05-...` | مستند آموزشی |
| بخش ۱۱ | کرت‌های خردشده، $E(a)/E(b)$، ۴ خطای استاندارد، اندرسون | `StatsEngine.splitPlotAnova`, `AnovaTable.tsx` | `tests/peighambari_book.test.ts`, `tests/comprehensive.test.ts` |
| کدهای SAS | مثال‌های SAS پایان هر بخش کتاب | `StatsEngine.generateSoftwareCode`, `SoftwareCodePanel.tsx` | `tests/comprehensive.test.ts` |
