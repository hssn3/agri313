# نقشه راه فنی طرح‌های پیشرفته SAS در سامانه SmartAgri Analyze

این سند معماری، مدل‌های ریاضی، معادل‌های دقیق **SAS 9.4 (`PROC GLM` / `PROC MIXED`)** و برنامه فازبندی‌شده برای افزودن طرح‌های آزمایشی پیشرفته کشاورزی به موتور `StatsEngine` و `sasOutputEngine` را مستند می‌کند.

---

## ۱. فاز اول: تجزیه مرکب (Combined ANOVA در مکان‌ها / سال‌ها)

پرکاربردترین تحلیل پایان‌نامه‌های دکتری و مقالات کشاورزی (بخش ۱۲ کتاب مرجع دکتر پیغمبری).

### ۱.۱ ساختار داده و تنظیمات ورودی
- افزودن ستون `environment?: string` (یا `location?: string`, `year?: string`) به `DataRow`
- افزودن `combined?: { environments: number; baseDesign: 'RCBD' | 'CRD' | 'FACTORIAL' | 'SPLIT_PLOT'; envEffectType: 'random' | 'fixed'; repEffectType: 'random' | 'fixed' }` به `ExperimentalConfig`

### ۱.۲ پیش‌شرط الزامی پیش از ادغام (آزمون همگنی واریانس خطاها)
1. اجرای مستقل ANOVA در هر محیط $e = 1, \dots, E$ و استخراج $(MS_{E,e}, df_{E,e})$.
2. اجرای **آزمون بارتلت** (`StatsEngine.bartlettTestFromVariances`) و **آزمون F بیشینه هارتلی** ($F_{\max} = \max(MS_{E,e}) / \min(MS_{E,e})$).
3. در صورت عدم همگنی ($p < 0.05$): صدور هشدار علمی خودکار و پیشنهاد تبدیل داده یا تجزیه جداگانه/وزن‌دار.

### ۱.۳ جدول ANOVA و امید ریاضی میانگین مربعات (EMS) — پایه RCBD
| منبع تغییرات | درجه آزادی ($df$) | مخرج آزمون $F$ (مدل مختلط: محیط تصادفی، تیمار ثابت) |
|---|---|---|
| محیط ($E$: سال/مکان) | $e - 1$ | $MS_{R(E)}$ |
| تکرار درون محیط $R(E)$ | $e(r - 1)$ | $MS_{\text{Pooled Error}}$ |
| تیمار ($T$) | $t - 1$ | **$MS_{T \times E}$** (نه خطای مرکب!) |
| اثر متقابل $T \times E$ | $(t - 1)(e - 1)$ | $MS_{\text{Pooled Error}}$ |
| خطای مرکب (Pooled Error) | $e(r - 1)(t - 1)$ | — |

- در حالتی که چند اثر تصادفی وجود داشته باشد (مثلاً سال و مکان همزمان)، محاسبه **آماره $F$ تقریبی ساترثویت (Satterthwaite)** و درجات آزادی مؤثر:
  $$\nu' = \frac{(c_1 MS_1 + c_2 MS_2)^2}{\frac{(c_1 MS_1)^2}{df_1} + \frac{(c_2 MS_2)^2}{df_2}}$$

### ۱.۴ معادل SAS 9.4
```sas
PROC GLM DATA=COMBINED;
  CLASS env block trt;
  MODEL yield = env block(env) trt env*trt;
  RANDOM env block(env) env*trt / TEST;
  TEST H=env E=block(env);
  TEST H=trt E=env*trt;
  MEANS trt / DUNCAN E=env*trt LINES;
RUN; QUIT;
```

---

## ۲. فاز دوم: طرح کرت‌های دوبار خردشده (Split-Split-Plot)

کاربرد در آزمایش‌های سه‌عاملی با محدودیت اجرایی دو مرحله‌ای (مثلاً آبیاری در کرت اصلی، تاریخ کاشت در کرت فرعی، رقم در کرت فرعیِ فرعی).

### ۲.۱ ساختار داده
- افزودن `factorC?: number` / `subSubPlot?: number` به `DataRow`
- افزودن `subSubPlots?: number; labelSubSub?: string` به `ExperimentalConfig.plots`

### ۲.۲ سه طبقه خطای آزمایشی و جدول ANOVA
- **خطای الف ($E_a = \text{Block} \times A$):** $df_a = (r-1)(a-1)$ — آزمون `Block` و `A`
- **خطای ب ($E_b = \text{Block} \times B(A)$):** $df_b = a(r-1)(b-1)$ — آزمون `B` و `A×B`
- **خطای ج ($E_c = \text{Residual}$):** $df_c = ab(r-1)(c-1)$ — آزمون `C`، `A×C`، `B×C` و `A×B×C`
- محاسبه هر سه ضریب تغییرات `CV(a)`، `CV(b)` و `CV(c)` و خطاهای استاندارد مقایسه میانگین (۶ فرمول خطای استاندارد + تقریب Cochran-Cox / Satterthwaite برای مقایسه‌های بین‌سطحی).

### ۲.۳ معادل SAS 9.4
```sas
PROC GLM DATA=SSP;
  CLASS block A B C;
  MODEL yield = block A block*A B A*B block*B(A) C A*C B*C A*B*C;
  TEST H=block A E=block*A;
  TEST H=B A*B E=block*B(A);
  MEANS A / DUNCAN E=block*A LINES;
  MEANS B / DUNCAN E=block*B(A) LINES;
  MEANS C / DUNCAN LINES;
RUN; QUIT;
```

---

## ۳. فاز سوم: فاکتوریل سه‌عاملی ($a \times b \times c$) و کرت‌های نواری (Strip-Plot / Split-Block)

### ۳.۱ فاکتوریل سه‌عاملی (پایه CRD یا RCBD)
- تفکیک کامل ۷ منبع اثر: `A`, `B`, `C`, `A×B`, `A×C`, `B×C`, `A×B×C`
- برش اثر متقابل دوطرفه و سه‌طرفه (`SLICE`) + نمایش جداول میانگین حاشیه‌ای و ترکیبی

### ۳.۲ کرت‌های نواری (Strip-Plot)
- سه خطای مستقل:
  - $E_a = \text{Block} \times A$ با $df = (r-1)(a-1)$
  - $E_b = \text{Block} \times B$ با $df = (r-1)(b-1)$
  - $E_c = \text{Block} \times A \times B$ با $df = (r-1)(a-1)(b-1)$
- در SAS:
```sas
PROC GLM DATA=STRIP;
  CLASS block A B;
  MODEL yield = block A block*A B block*B A*B;
  TEST H=A E=block*A;
  TEST H=B E=block*B;
RUN; QUIT;
```

---

## ۴. فاز چهارم: موتور ماتریسی GLM (`Type III SS` و `LSMEANS` برای داده‌های نامتعادل چندعاملی)

برای تطابق کامل با `PROC GLM` و `PROC MIXED` در داده‌های دارای چندین سلول گمشده یا تکرارهای نامساوی در طرح‌های چندعاملی:

1. **ساخت ماتریس طراحی $X$ (Cell-Means / Reference Coding):** تشکیل ماتریس $X^T X$ و حل دستگاه نرمال با **تجزیه QR / شبه‌وارون مور-پنروز (SVD / Moore-Penrose Generalized Inverse)** مشابه روش `G2` در SAS.
2. **محاسبه دقیق Type I و Type III SS:**
   - $SS_{\text{Type I}}$: تفاضل متوالی $R(\beta_k \mid \beta_1, \dots, \beta_{k-1})$
   - $SS_{\text{Type III}}$: فرم درجه دوم $Q = (L\hat{\beta})^T [L (X^T X)^- L^T]^{-1} (L\hat{\beta})$ با ماتریس کنتراست متعادل $L$
3. **محاسبه `LSMEANS` (میانگین‌های حداقل مربعات تعدیل‌شده):**
   - $\widehat{\text{LSM}} = L_{\text{lsm}} \hat{\beta}$ با خطای استاندارد $\text{SE} = \sqrt{MS_E \cdot L_{\text{lsm}} (X^T X)^- L_{\text{lsm}}^T}$
   - مقایسه زوجی `PDIFF` با تعدیل `ADJUST=TUKEY` (تعمیم Tukey-Kramer).
4. **پشتیبانی از طرح‌های بلوک ناقص (Lattice / Alpha-Lattice):**
   - با مدل خطی مختلط REML (معادل `PROC MIXED`) برای پژوهش‌های اصلاح نباتات با تعداد ارقام بالا ($t \ge 16$).

---

## ۵. زمان‌بندی پیشنهادی و معیار پذیرش علمی

| فاز | دامنه اجرایی | معیار راستی‌آزمایی پیش از انتشار |
|---|---|---|
| **فاز ۱** | تجزیه مرکب (Combined ANOVA) + بارتلت خطاها + ساترثویت | تطبیق عددی با مثال‌های بخش ۱۲ کتاب دکتر پیغمبری و خروجی `PROC GLM` |
| **فاز ۲** | Split-Split-Plot + Strip-Plot + ۶ خطای استاندارد | تطبیق کامل سه طبقه خطا و $F$ با `PROC GLM` و بسته `agricolae` در R |
| **فاز ۳** | فاکتوریل سه‌عاملی + برش سه‌طرفه (`SLICE`) | بستار دقیق $SS$ و تطبیق `Type I / III SS` در حالت متعادل |
| **فاز ۴** | هسته ماتریسی `Type III SS / LSMEANS / Tukey-Kramer` | تطبیق با خروجی `PROC GLM` روی دیتاست‌های نامتعادل با چند سلول گمشده |
