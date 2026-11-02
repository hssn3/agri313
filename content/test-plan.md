# طرح تست صحت عددی متن آموزشی (`src/engine/tutor.ts`)

## ۱) مبنای بررسی‌شده
- موتور واقعی کلاس `StatsEngine` با متدهای **استاتیک** است (`repo/src/engine/statsEngine.ts`)؛ نام‌های `calculateStats`, `crdAnova`, `rcbdAnova`, `lsdAnova`, `factorialAnova`, `splitPlotAnova`, `postHoc`, `correlationMatrix`, `regression`, `validate` همگی متد کلاس‌اند، نه تابع مستقل.
- `validate` آرایهٔ پیام فارسی برمی‌گرداند (خالی = سالم) و `assertValid` در صورت خطا throw می‌کند.
- `AnovaResult = { traitName, sources[] }`؛ هر `AnovaSource` شامل `df, ss, ms, fCalc, fTab05, fTab01, significance, pValue`. `PostHocResult` شامل `groups[], mse, dfE`. `ComparisonMethod = 'DUNCAN' | 'TUKEY' | 'LSD'`. `DesignType` پنج مقدار CRD/RCBD/LSD/FACTORIAL/SPLIT_PLOT.
- `tutor.ts` هنوز موجود نیست → قرارداد فرضی: `buildTutorText(ctx) → string`. اگر امضا تغییر کند فقط آداپتور عوض می‌شود، نه سنجه‌ها.
- اجرا از ریشهٔ `repo/`: `npx tsx --test tests/tutor.test.ts` (بدون تغییر `package.json`).

## ۲) هارنس سنجش
1. `normalize(s)`: ارقام فارسی/عربی → ASCII، `٫`→`.`، حذف `٬` و `،` بین ارقام، `−`→`-`.
2. `nums(s)`: پس از نرمال‌سازی `/\d+(?:\.\d+)?/g`؛ برای هر توکن مقدار `value` و `decimals` ثبت می‌شود.
3. `oracle(result)`: پیمایش بازگشتی خروجی موتور و گردآوری همهٔ اعداد متناهی با برچسب مسیر (مثل `sources[treatment].fCalc`).
4. `match(t)`: تلورانس = `0.5×10^-t.decimals + 1e-9` (پنجرهٔ گِرد کردن همان تعداد اعشار) و مقایسه با نزدیک‌ترین عدد oracle.

```ts
for (const t of nums(text)) {
  const tol = 0.5 * 10 ** -t.decimals + 1e-9;
  assert.ok(oracle.some(o => Math.abs(o.value - t.value) <= tol), `عدد یتیم: ${t.raw}`);
}
```

## ۳) موارد تست

| # | نام تست | ورودی | انتظار | روش سنجش |
|---|---|---|---|---|
| T1 | `numbers-match-engine` | ۵ طرح × ۳ صفت (دادهٔ کامل و سالم) | هر عدد متن به یک عدد موتور در پنجرهٔ گِرد خودش نگاشت شود؛ صفر عدد یتیم؛ حداقل ۱۰ عدد در هر گزارش | `nums(text)` منهای `oracle` = ∅؛ شمارش اعداد برای رد پاس‌شدنِ متن خلوت |
| T2 | `mentioned-implies-correct` | همان ورودی T1 | هر منبع ANOVA که نامش در متن آمده، `fCalc` و `significance` درست را همراه داشته باشد | استخراج نام منابع از متن، تطبیق با `source` موتور، جست‌وجوی عدد متناظر با همان تلورانس؛ منبع نام‌برده بدون عدد = شکست |
| T3 | `posthoc-15-combos` | ۵ طرح × ۳ روش (`DUNCAN`,`TUKEY`,`LSD`) | متن غیرخالی (≥ ۸۰ نویسه)، نام روش، `groups.length` برابر تعداد سطوح عامل، `mse` و `dfE` حاضر، حروف گروه‌بندی یکتا و ≤ `groups.length` | طول رشته + regex نام روش + شمارش حروف + تطبیق `mse`/`dfE` با oracle |
| T4 | `formula-substitution` | دادهٔ با `MS_t` و `MS_e` مشخص | الگوی `F = MS_t / MS_e = X / Y = Z`؛ `X/Y ≈ Z` تا ۳ اعشار و X,Y,Z هر سه در oracle | regex سه‌گروهی + بازمحاسبهٔ مستقل؛ در صورت وجود `CV = (SD/mean)×100` بازمحاسبه شود |
| T5 | `warnings-fire` | ۴ ورودی هدف‌دار: CV>۲۰٪، SW p<۰.۰۵، `p>0.05`، دادهٔ ناقص (تکرار غایب → `validate` غیرخالی) | هر مورد هشدار مربوطه را دارد | regex کلیدواژه (CV / نرمال / معنادار / ناقص) + تطبیق عدد آستانه با oracle |
| T6 | `warnings-silent` | دادهٔ سالم: CV پایین، نرمال، معنادار | هیچ کلیدواژهٔ هشدار ظاهر نشود | نبودِ regex هشدارها؛ کنترل منفی تا هشدارِ همیشه‌روشن بی‌جریمه نماند |
| T7 | `deterministic-no-nan` | همان T1، سه اجرا + یک اجرا با کلیدهای شیء جابه‌جا | سه خروجی byte-identical؛ بدون `NaN/Infinity/undefined/null/[object`؛ همهٔ اعداد متناهی | `===` روی رشته، regex ممنوعه، `Number.isFinite` روی اعداد استخراجی |
| T8 | `missing-trait-no-undefined` | صفتی با ۲ مقدار (زیر آستانهٔ `vals.length < 3` در `calculateStats`) | صفت کامل حذف شود یا پیام «داده کافی نیست» بیاید؛ هرگز `undefined` | بررسی نبود کلید صفت + نبود توکن ممنوعه |
| T9 | `persian-and-mojibake` | خروجی همهٔ موارد بالا | بدون `U+FFFD`، بدون `[\u00C3\u00D8\u00D9\u00DA\u00DB]`، نسبت حروف فارسی ≥ ۶۰٪ حروف، ارقام یکدست در هر عدد، پرانتز و درصد متوازن | شمارش نویسه + regex mojibake + شمارش ارقام مخلوط در یک توکن |

## ۴) قواعد اجرا و ریسک
- آستانه‌ها (CV ۲۰٪، alpha ۰.۰۵) از پیکربندی خوانده شوند؛ تست همان مقدار را مبنا می‌گیرد، نه عدد هاردکد.
- پیام شکست باید سه چیز را نشان دهد: متن استخراج‌شده، مقدار موتور، و مسیر oracle.
- ریسک اصلی: گِرد کردن متن به ۱ یا ۲ اعشار → تلورانس وابسته به اعشار است، نه مقدار ثابت؛ تلورانس مطلق ثابت باعث شکست کاذب می‌شود.
- خارج از دامنه: تست UI/API و افزودن اسکریپت `test:tutor` به `package.json` (پیشنهاد، بدون تغییر).
