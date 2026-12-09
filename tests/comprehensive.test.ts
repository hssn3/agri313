/**
 * tests/comprehensive.test.ts
 * تست‌های عملی جامع روی پروژه‌های نمونه واقعی کشاورزی در تمامی بخش‌های SmartAgri Analyze
 * بررسی انطباق کامل با کتاب دکتر سیدعلی پیغمبری، استانداردهای علم روز، خوانایی خروجی‌ها و نبود باگ
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { StatsEngine } from '../src/engine/statsEngine.js';
import { runLocalAnalysis } from '../src/services/localEngine.js';
import { buildTutorReport } from '../src/engine/tutor.js';
import { generateFullReport, interpretAnova, interpretPostHoc } from '../src/engine/interpreter.js';
import { dunnettCritical, fCritical, tCritical } from '../src/engine/distributions.js';
import { DesignType } from '../src/types/index.js';
import {
  SAMPLE_DATA,
  CRD_UNBALANCED_SAMPLE,
  RCBD_MISSING_SAMPLE,
} from '../src/services/sampleData.js';

const close = (a: number, b: number, tol = 0.05) => Math.abs(a - b) <= tol;
const rowBy = (res: any, needle: string) => res.sources.find((s: any) => s.source.includes(needle));

// ================================================================
// ۱) اعتبارسنجی توزیع دقیق دانت (Dunnett 1964 / SAS / R) و کران‌های پویای F و t
// ================================================================
test('توزیع دقیق دانت (Dunnett 1964 / SAS / R) و کران‌های بحرانی F و t در df=1', () => {
  // مقادیر دقیق دوطرفه دانت (Dunnett 1964, Biometrics 20:482-491 — مطابق SAS PROC GLM و R mvtnorm)
  // یادآوری: جدول ۱۰ کتاب پیغمبری بازچاپ تقریب ۱۹۵۵ دانت است (مثلاً 2.94 به جای مقدار دقیق 2.88 برای p=3, df=8)
  const d38 = dunnettCritical(0.05, 3, 8, true);
  const d210 = dunnettCritical(0.05, 2, 10, true);
  const d412 = dunnettCritical(0.05, 4, 12, true);
  const d520 = dunnettCritical(0.05, 5, 20, true);
  assert.ok(close(d38, 2.88, 0.02), `p=3,df=8 => ${d38} (مقدار دقیق Dunnett 1964: 2.88)`);
  assert.ok(close(d210, 2.57, 0.02), `p=2,df=10 => ${d210} (مقدار دقیق Dunnett 1964: 2.57)`);
  assert.ok(close(d412, 2.81, 0.02), `p=4,df=12 => ${d412} (مقدار دقیق Dunnett 1964: 2.81)`);
  assert.ok(close(d520, 2.735, 0.02), `p=5,df=20 => ${d520} (مقدار دقیق Dunnett 1964: 2.735)`);
  // تطابق کامل دانت یک‌طرفه با جدول ۱۱ پیوست کتاب دکتر پیغمبری (ص ۳۹۲–۳۹۳)
  assert.ok(close(dunnettCritical(0.05, 3, 8, false), 2.42, 0.02), 'جدول ۱۱ یک‌طرفه p=3,df=8 باید 2.42 باشد');
  assert.ok(close(dunnettCritical(0.05, 5, 20, false), 2.39, 0.02), 'جدول ۱۱ یک‌طرفه p=5,df=20 باید 2.39 باشد');
  // اتحاد علمی: مقدار دانت همواره بین t بدون تعدیل (LSD) و t بونفرونی قرار دارد
  assert.ok(d38 > tCritical(0.05, 8) && d38 < tCritical(0.05 / 3, 8), 'دانت باید دقیقاً بین LSD و بونفرونی باشد');
  // کران بالای پویا برای df=1
  const f11 = fCritical(0.01, 1, 1);
  assert.ok(f11 > 4000 && f11 < 4100, `F_0.01(1,1) = ${f11} (جدول ص ۳۷۱: 4052)`);
  const t1 = tCritical(0.01, 1);
  assert.ok(close(t1, 63.657, 0.2), `t_0.01(1) = ${t1} (جدول ص ۳۶۷: 63.657)`);
});

// ================================================================
// ۲) پروژه نمونه ۱: آزمایش چندصفته CRD (گندم × ۵ سطح نیتروژن، همبستگی و منحنی پاسخ درجه دوم)
// ================================================================
test('پروژه نمونه عملی ۱ (CRD چندصفته): ANOVA، همه ۵ آزمون Post-Hoc، منحنی پاسخ بهینه، گزارش و کدهای SAS/R', () => {
  // داده واقعی‌نمای پاسخ عملکرد گندم (تن/هکتار) و میزان نیتروژن (kg/ha) با نقطه بهینه نزدیک به ۱۵۰ کیلوگرم
  const doses = [
    { name: 'شاهد (N0)', n: 0, yields: [3.1, 3.3, 3.0, 3.2] },
    { name: 'N50', n: 50, yields: [4.6, 4.8, 4.5, 4.7] },
    { name: 'N100', n: 100, yields: [5.9, 6.1, 5.8, 6.0] },
    { name: 'N150', n: 150, yields: [6.4, 6.6, 6.3, 6.5] },
    { name: 'N200', n: 200, yields: [6.1, 6.0, 6.2, 5.9] },
  ];
  const data = doses.flatMap((d, di) =>
    d.yields.map((y, r) => ({
      id: `p1_${di}_${r}`,
      rep: r + 1,
      treatment: d.name,
      values: {
        Nitrogen: String(d.n),
        Yield: String(y),
      },
    }))
  );
  const cfg = {
    treatments: 5,
    replications: 4,
    traits: ['Nitrogen', 'Yield'],
    researchTitle: 'بررسی منحنی پاسخ عملکرد گندم به سطوح کود نیتروژن',
    researcherName: 'مهندس آزمون',
  };

  for (const method of ['DUNCAN', 'TUKEY', 'LSD', 'SNK', 'DUNNETT'] as const) {
    const res = runLocalAnalysis({
      data,
      traits: cfg.traits,
      designType: DesignType.CRD,
      config: cfg,
      method,
    });

    const anovaY = res.anovaResults.Yield;
    assert.ok(anovaY, 'ANOVA صفت Yield ساخته نشد');
    assert.equal(rowBy(anovaY, 'تیمار').significance, '**');
    assert.ok(anovaY.cv! < 5, `CV باید کم باشد: ${anovaY.cv}`);

    const ph = res.postHocResults.Yield;
    assert.equal(ph.method, method);
    if (method === 'DUNNETT') {
      assert.equal(ph.controlName, 'شاهد (N0)', 'شاهد باید به درستی شناسایی شود');
      const interp = interpretPostHoc(ph);
      assert.ok(interp.includes('دانت'), 'تفسیر دانت باید نام آزمون دانت را داشته باشد');
      assert.ok(!interp.includes('"('), 'نباید کاراکترهای (شاهد) را به عنوان حرف گروه‌بندی بشکند');
    }
    if (method === 'SNK') {
      assert.ok(ph.lsrTable && ph.lsrTable[2] && ph.lsrTable[5], 'جدول دامنه‌ای SNK باید تولید شود');
    }

    // منحنی پاسخ درجه دوم (بخش ۹ کتاب): باید نقطه بهینه (حداکثر) نزدیک به ۱۶۰ کیلوگرم بیابد
    assert.ok(res.polynomialResponses && res.polynomialResponses.length === 1);
    const poly = res.polynomialResponses[0];
    assert.equal(poly.optimalType, 'max', 'منحنی پاسخ نیتروژن باید ماکزیمم داشته باشد');
    assert.ok(poly.optimalX! > 130 && poly.optimalX! < 185, `نقطه بهینه N*=${poly.optimalX} خارج از انتظار`);
    assert.ok(poly.rSquare > 0.95, `R² منحنی درجه دوم باید بالا باشد: ${poly.rSquare}`);

    // خوانایی و سلامت گزارش نهایی و گزارش آموزشی
    const fullRep = generateFullReport({
      designType: DesignType.CRD,
      designTitle: 'طرح کاملاً تصادفی',
      config: cfg,
      traitStats: res.traitStats,
      anovaResults: res.anovaResults,
      postHocResults: res.postHocResults,
      correlationMatrix: res.correlationMatrix,
      regressionResults: res.regressionResults,
    });
    assert.ok(!/NaN|undefined|Infinity/.test(fullRep), `مقدار نامعتبر در گزارش (${method})`);

    const tutor = buildTutorReport({ designType: DesignType.CRD, config: cfg, result: res, method });
    assert.ok(!/NaN|undefined|Infinity/.test(tutor.plainText), `مقدار نامعتبر در گزارش آموزشی (${method})`);

    // کدهای نرم‌افزاری خوداجرا
    assert.ok(res.softwareCode?.rCode.includes('data <- data.frame('), 'کد R باید data.frame کامل داشته باشد');
    assert.ok(res.softwareCode?.sasOutput.includes('The SAS System'), 'خروجی SAS باید تولید شود');
  }
});

// ================================================================
// ۳) پروژه نمونه ۲: CRD نامتعادل (مثال ۳-۲ گلرنگ ص ۴۳) — دقت خطای استاندارد جفتی و کنتراست نامتعادل
// ================================================================
test('پروژه نمونه عملی ۲ (CRD نامتعادل): خطای استاندارد واقعی در جفت‌های هم‌تکرار و کنتراست نامتعادل', () => {
  const s = CRD_UNBALANCED_SAMPLE;
  const anova = StatsEngine.crdAnova(s.data, ['OilPct'], s.config).OilPct;
  const phLsd = StatsEngine.postHoc(s.data, 'OilPct', anova, 'LSD', s.config);
  // رقم B (میانگین 2، r=3) و رقم C (میانگین 11، r=3) — طبق ص ۴۵ کتاب اختلاف = 9 بسیار معنی‌دار است
  // رقم A (میانگین 5، r=4) و رقم D (میانگین 6.5، r=2) — اختلاف = 1.5 غیرمعنی‌دار است
  const map = Object.fromEntries(phLsd.groups.map(g => [g.name, g.letter]));
  assert.ok([...map['رقم A']].some(l => map['رقم D'].includes(l)), `A(${map['رقم A']}) و D(${map['رقم D']}) باید حرف مشترک داشته باشند`);
  assert.ok(![...map['رقم B']].some(l => map['رقم C'].includes(l)), `B(${map['رقم B']}) و C(${map['رقم C']}) نباید حرف مشترک داشته باشند`);

  // کنتراست نامتعادل: مقایسه میانگین رقم A (r=4, mean=5) در برابر رقم D (r=2, mean=6.5)
  // SS_Q = (5 - 6.5)^2 / (1/4 + 1/2) = 2.25 / 0.75 = 3.0
  const contrasts = StatsEngine.calculateContrasts(
    s.data,
    'OilPct',
    [{ name: 'A vs D (نامتعادل)', coeffs: { 'رقم A': 1, 'رقم B': 0, 'رقم C': 0, 'رقم D': -1 } }],
    rowBy(anova, 'خطا').ms,
    rowBy(anova, 'خطا').df,
    4
  );
  assert.ok(close(contrasts[0].ss, 3.0, 0.01), `SS کنتراست نامتعادل=${contrasts[0].ss} (مقدار دقیق = 3.00)`);
});

// ================================================================
// ۴) پروژه نمونه ۳: مثال ۳-۴ کتاب (ص ۹۸–۱۰۰) — RCBD + کارآیی نسبی RE=405% + برآورد یتس
// ================================================================
test('پروژه نمونه عملی ۳ (مثال ۳-۴ آفتابگردان ص ۹۸): RCBD، کارآیی نسبی RE=405% و برآورد یتس X32=7.5', () => {
  const matrix = [
    // تاریخ ۱..۳ × واریته A..E
    [3, 4, 5, 7, 11],
    [4, 8, 9, 8, 13],
    [5, 9, 10, 12, 15],
  ];
  const names = ['A', 'B', 'C', 'D', 'E'];
  const data = matrix.flatMap((row, r) =>
    row.map((v, i) => ({
      id: `sf_${r}_${i}`,
      rep: r + 1,
      treatment: names[i],
      values: { Flowering: String(v) },
    }))
  );
  const cfg = { treatments: 5, replications: 3, traits: ['Flowering'] };
  const res = StatsEngine.rcbdAnova(data, ['Flowering'], cfg).Flowering;

  assert.ok(close(res.cf!, 1008.6, 0.05), `CF=${res.cf}`);
  assert.ok(close(rowBy(res, 'تیمار').ss, 128.4, 0.05));
  assert.ok(close(rowBy(res, 'بلوک').ss, 44.4, 0.05));
  assert.ok(close(rowBy(res, 'خطا').ss, 7.6, 0.05));
  assert.ok(close(res.relativeEfficiency!, 405, 5), `RE=${res.relativeEfficiency}% (کتاب ص ۱۰۰: 405%)`);

  // حذف C در تکرار ۲ (دقیقاً بخش ۴ مثال ۳-۴ ص ۱۰۰ کتاب → X_32 = 7.5)
  const missingData = data.map(d => (d.rep === 2 && d.treatment === 'C' ? { ...d, values: { Flowering: '' } } : d));
  const resMiss = StatsEngine.rcbdAnova(missingData, ['Flowering'], cfg).Flowering;
  assert.ok(resMiss.missingPlot, 'باید داده گمشده را برآورد کند');
  assert.ok(close(resMiss.missingPlot!.estimatedValue, 7.5, 0.01), `برآورد یتس=${resMiss.missingPlot!.estimatedValue} (کتاب: 7.5)`);
  assert.equal(rowBy(resMiss, 'خطا').df, 7, 'df خطا باید 8-1=7 شود');

  // بررسی تزریق مقدار برآوردی در میانگین Post-Hoc تیمار C: (5 + 7.5 + 10) / 3 = 7.5
  const phMiss = StatsEngine.postHoc(missingData, 'Flowering', resMiss, 'LSD', cfg);
  const cGrp = phMiss.groups.find(g => g.name === 'C')!;
  assert.ok(close(cGrp.mean, 7.5, 0.01), `میانگین اصلاح‌شده C=${cGrp.mean} (انتظار: 7.5)`);
});

// ================================================================
// ۵) پروژه نمونه ۴: مثال ۳-۵ کتاب (ص ۱۳۴–۱۳۶) — مربع لاتین + RE سه‌گانه + داده گمشده یتس
// ================================================================
test('پروژه نمونه عملی ۴ (مثال ۳-۵ گوساله ص ۱۳۴): مربع لاتین، کارآیی نسبی سه‌گانه و داده گمشده یتس', () => {
  const rows: [number, number, string, number][] = [
    [1, 1, 'A', 31], [1, 2, 'B', 27], [1, 3, 'C', 22], [1, 4, 'D', 24],
    [2, 1, 'C', 24], [2, 2, 'D', 30], [2, 3, 'A', 32], [2, 4, 'B', 26],
    [3, 1, 'B', 25], [3, 2, 'A', 29], [3, 3, 'D', 28], [3, 4, 'C', 26],
    [4, 1, 'D', 34], [4, 2, 'C', 24], [4, 3, 'B', 27], [4, 4, 'A', 35],
  ];
  const data = rows.map(([r, c, t, v], i) => ({
    id: `ls5_${i}`,
    rep: r,
    row: r,
    col: c,
    treatment: t,
    values: { Gain: String(v) },
  }));
  const cfg = { treatments: 4, replications: 4, traits: ['Gain'] };
  const res = StatsEngine.lsdAnova(data, ['Gain'], cfg).Gain;

  assert.ok(close(res.cf!, 12321, 0.1));
  assert.ok(close(rowBy(res, 'ردیف').ss, 35.0, 0.05));
  assert.ok(close(rowBy(res, 'ستون').ss, 3.5, 0.05));
  assert.ok(close(rowBy(res, 'تیمار').ss, 135.5, 0.05));
  assert.ok(close(rowBy(res, 'خطا').ss, 43.0, 0.05));
  // مقایسه با محاسبات دقیق کتاب ص ۱۳۶: RE(Row)=73.8%, RE(Col)=108%, RE(CRD)=95.8%
  assert.ok(close(res.relativeEfficiency!, 73.8, 1.0), `RE(Row)=${res.relativeEfficiency}% (کتاب: 73.8%)`);
  assert.ok(close(res.relativeEfficiencyCol!, 108.0, 1.0), `RE(Col)=${res.relativeEfficiencyCol}% (کتاب: 108.0%)`);
  assert.ok(close(res.relativeEfficiencyCrd!, 95.8, 1.0), `RE(CRD)=${res.relativeEfficiencyCrd}% (کتاب: 95.8%)`);

  // داده گمشده در ردیف ۳، ستون ۳ (تیمار D): کتاب ص ۱۳۶ → 27.33
  const missData = data.map(d => (d.row === 3 && d.col === 3 ? { ...d, values: { Gain: '' } } : d));
  const resMiss = StatsEngine.lsdAnova(missData, ['Gain'], cfg).Gain;
  assert.ok(resMiss.missingPlot, 'مربع لاتین باید ۱ داده گمشده را بدون خطای اعتبارسنجی برآورد کند');
  assert.ok(close(resMiss.missingPlot!.estimatedValue, 27.3333, 0.05), `یتس مربع لاتین=${resMiss.missingPlot!.estimatedValue} (کتاب: 27.33)`);
  assert.equal(rowBy(resMiss, 'خطا').df, 5, 'df خطا باید 6-1=5 باشد');

  // بررسی خوداجرا بودن کد R مربع لاتین
  const full = runLocalAnalysis({ data, traits: ['Gain'], designType: DesignType.LSD, config: cfg, method: 'DUNCAN' });
  assert.ok(full.softwareCode?.rCode.includes('data <- data.frame('), 'کد R مربع لاتین باید data.frame بسازد');
});

// ================================================================
// ۶) پروژه نمونه ۵: فاکتوریل ۲×۲ در CRD (مثال ۲-۸) + فاکتوریل ۳×۲ در RCBD (مثال ۴-۸) + برش اثر متقابل
// ================================================================
test('پروژه نمونه عملی ۵ (فاکتوریل CRD و RCBD): تطبیق کامل با مثال ۲-۸ و ۴-۸ کتاب و بستار برش اثر متقابل', () => {
  // الف) مثال ۲-۸ کتاب (ص ۲۰۹) در پایه CRD
  const fac28 = SAMPLE_DATA.FACTORIAL;
  const res28 = runLocalAnalysis({
    data: fac28.data,
    traits: ['RootYield'],
    designType: DesignType.FACTORIAL,
    config: fac28.config,
    method: 'DUNCAN',
  });
  const anova28 = res28.anovaResults.RootYield;
  assert.equal(rowBy(anova28, 'خطا').df, 12, 'مثال ۲-۸ در پایه CRD باید df_E = 12 داشته باشد');
  assert.ok(close(rowBy(anova28, 'خطا').ss, 97.525, 0.1), `SSE=${rowBy(anova28, 'خطا').ss} (کتاب: 97.53)`);
  assert.ok(close(rowBy(anova28, 'فاکتور A').fCalc, 33.50, 0.1), `F_A=${rowBy(anova28, 'فاکتور A').fCalc} (کتاب: 33.50)`);

  // بررسی بستار برش‌های اثر متقابل (کتاب ص ۲۱۴): SS(A|b1) + SS(A|b2) = SS_A + SS_AB = 272.25 + 1.1025 = 273.3525
  const slices = res28.interactionSlices?.RootYield ?? [];
  assert.equal(slices.length, 4, 'باید ۴ برش اثر ساده (۲ تا برای B در A و ۲ تا برای A در B) محاسبه شود');
  const sumAInB = slices[2].ss + slices[3].ss;
  assert.ok(close(sumAInB, 273.3525, 0.05), `جمع برش‌های A در B (${sumAInB}) باید برابر SS_A + SS_AB (273.35) باشد`);
  assert.ok(res28.softwareCode?.rCode.includes('data <- data.frame('), 'کد R فاکتوریل باید data.frame داشته باشد');

  // ب) مثال ۴-۸ کتاب (ص ۲۱۹–۲۲۰): فاکتوریل ۳×۲ در پایه RCBD
  const fac48Rows = [
    // بلوک ۱..۳
    [1, 1, 1, 2], [1, 1, 2, 3], [1, 2, 1, 1], [1, 2, 2, 4], [1, 3, 1, 3], [1, 3, 2, 7],
    [2, 1, 1, 2], [2, 1, 2, 2], [2, 2, 1, 2], [2, 2, 2, 3], [2, 3, 1, 2], [2, 3, 2, 5],
    [3, 1, 1, 1], [3, 1, 2, 3], [3, 2, 1, 3], [3, 2, 2, 3], [3, 3, 1, 4], [3, 3, 2, 4],
  ].map(([rep, fa, fb, v], idx) => ({
    id: `f48_${idx}`,
    rep,
    factorA: fa,
    factorB: fb,
    treatment: `a${fa}b${fb}`,
    values: { Y: String(v) },
  }));
  const cfg48 = { treatments: 6, replications: 3, traits: ['Y'], factors: { factorA: 3, factorB: 2, baseDesign: 'RCBD' as const } };
  const anova48 = StatsEngine.factorialAnova(fac48Rows, ['Y'], cfg48).Y;
  assert.ok(close(rowBy(anova48, 'فاکتور A').ss, 13.0, 0.05));
  assert.ok(close(rowBy(anova48, 'فاکتور B').ss, 10.89, 0.05));
  assert.ok(close(rowBy(anova48, 'A×B').ss, 1.44, 0.05));
  assert.equal(rowBy(anova48, 'خطا').df, 10);
  assert.ok(close(rowBy(anova48, 'فاکتور A').fCalc, 6.96, 0.1));
  assert.ok(close(rowBy(anova48, 'فاکتور B').fCalc, 11.67, 0.1));
});

// ================================================================
// ۷) پروژه نمونه ۶: کرت‌های خردشده (Split-Plot) + ۴ خطای استاندارد + اندرسون گمشده + هشدار MS_Eb > MS_Ea
// ================================================================
test('پروژه نمونه عملی ۶ (Split-Plot): ۴ خطای استاندارد، اندرسون گمشده، خروجی SAS دقیق و هشدار MS_Eb > MS_Ea', () => {
  const sp = SAMPLE_DATA.SPLIT_PLOT;
  const full = runLocalAnalysis({
    data: sp.data,
    traits: ['Yield'],
    designType: DesignType.SPLIT_PLOT,
    config: sp.config,
    method: 'DUNCAN',
  });
  const anova = full.anovaResults.Yield;

  // ۴ خطای استاندارد مقایسه میانگین (بخش ۱۱-۶ ص ۳۲۲)
  assert.equal(anova.splitPlotSE?.length, 4);
  assert.ok(anova.splitPlotSE!.every(se => se.seDiff > 0 && se.lsd05 > 0));
  // بررسی دقیق SAS output: باید Error = 6 (خطای ب) و Model DF = 11 باشد
  assert.ok(full.softwareCode?.sasOutput.includes('Error                        6'), 'خروجی SAS کرت خردشده باید خطای ب (df=6) را به عنوان Error نشان دهد');
  assert.ok(full.softwareCode?.rCode.includes('data <- data.frame('), 'کد R کرت خردشده باید خوداجرا باشد');

  // برآورد مشاهده گمشده با فرمول اندرسون (بخش ۱۱-۷ ص ۳۲۴): حذف a3b2 در تکرار ۳
  const missSp = sp.data.map(d => (d.rep === 3 && d.factorA === 3 && d.factorB === 2 ? { ...d, values: { Yield: '' } } : d));
  const resMiss = StatsEngine.splitPlotAnova(missSp, ['Yield'], sp.config).Yield;
  assert.ok(resMiss.missingPlot, 'کرت خردشده باید ۱ داده گمشده را بدون خطای اعتبارسنجی برآورد کند');
  assert.equal(rowBy(resMiss, 'خطای ب').df, 5, 'df خطای ب باید 6-1=5 شود');
  assert.ok(resMiss.missingPlot!.estimatedValue > 10 && resMiss.missingPlot!.estimatedValue < 20);

  // تست هشدار علمی زمانی که MS_Eb > MS_Ea (بخش ۱۱-۵، ص ۳۱۷)
  const invertedRows = [
    // کرت‌های اصلی بسیار همگن در بلوک‌ها ولی کرت فرعی با نوسان متقابل بلوک×فرعی شدید
    [1, 1, 1, 10], [1, 1, 2, 25], [1, 2, 1, 12], [1, 2, 2, 27],
    [2, 1, 1, 24], [2, 1, 2, 11], [2, 2, 1, 26], [2, 2, 2, 13],
    [3, 1, 1, 15], [3, 1, 2, 20], [3, 2, 1, 17], [3, 2, 2, 22],
  ].map(([rep, fa, fb, v], idx) => ({
    id: `inv_${idx}`,
    rep,
    factorA: fa,
    factorB: fb,
    treatment: `a${fa}b${fb}`,
    values: { Y: String(v) },
  }));
  const invCfg = { treatments: 4, replications: 3, traits: ['Y'], plots: { mainPlots: 2, subPlots: 2 } };
  const invAnova = StatsEngine.splitPlotAnova(invertedRows, ['Y'], invCfg).Y;
  assert.ok(invAnova.splitPlotErrorNote, 'باید هنگام MS_Eb > MS_Ea هشدار علمی تفکیک RB تولید شود');
  const invText = interpretAnova(invAnova, DesignType.SPLIT_PLOT);
  assert.ok(invText.includes('R×B'), 'تفسیر ANOVA باید هشدار R×B را گزارش کند');
});

// ================================================================
// ۸) تست تبدیل داده‌ها (بخش ۶ کتاب، ص ۱۶۵–۱۷۰) و پایداری در برابر صفر
// ================================================================
test('تبدیل داده‌های بخش ۶ کتاب: جذری، لگاریتمی، زاویه‌ای (درصد و نسبت) و معکوس با صفر', () => {
  const rows = [
    { id: '1', rep: 1, treatment: 'T1', values: { Count: '0', Pct: '25', Prop: '0.25' } },
    { id: '2', rep: 2, treatment: 'T1', values: { Count: '4', Pct: '100', Prop: '1' } },
  ];
  const sqrtRes = StatsEngine.transformData(rows, 'Count', 'sqrt');
  assert.ok(close(parseFloat(sqrtRes[0].values.Count), Math.sqrt(0.5), 1e-4));
  const logRes = StatsEngine.transformData(rows, 'Count', 'log');
  assert.ok(close(parseFloat(logRes[0].values.Count), 0, 1e-4));
  const arcPct = StatsEngine.transformData(rows, 'Pct', 'arcsin');
  const arcProp = StatsEngine.transformData(rows, 'Prop', 'arcsin');
  assert.ok(close(parseFloat(arcPct[0].values.Pct), 30, 1e-3), 'arcsin(sqrt(0.25)) = 30°');
  assert.ok(close(parseFloat(arcProp[0].values.Prop), 30, 1e-3));
  assert.ok(close(parseFloat(arcPct[1].values.Pct), 90, 1e-3), 'arcsin(sqrt(1)) = 90°');
  const recRes = StatsEngine.transformData(rows, 'Count', 'reciprocal');
  assert.equal(parseFloat(recRes[0].values.Count), 0, 'معکوس صفر نباید Infinity بدهد');
  assert.ok(close(parseFloat(recRes[1].values.Count), 0.25, 1e-4));
});
