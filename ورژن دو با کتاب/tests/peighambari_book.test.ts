/**
 * tests/peighambari_book.test.ts
 * اعتبارسنجی مستقل تمامی مثال‌های کتاب مرجع:
 * «طرح‌های آزمایشی در علوم کشاورزی» تألیف دکتر سیدعلی پیغمبری، استاد دانشگاه تهران
 * اجرا: npx tsx --test tests/peighambari_book.test.ts
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { StatsEngine } from '../src/engine/statsEngine.js';
import { SAMPLE_DATA, CRD_UNBALANCED_SAMPLE } from '../src/services/sampleData.js';

const close = (a: number, b: number, tol = 0.1) => Math.abs(a - b) <= tol;
const rowBy = (res: any, needle: string) => res.sources.find((s: any) => s.source.includes(needle));

// ================================================================
// ۱) مثال ۱-۳ کتاب (ص ۳۲): مقایسه عملکرد چهار رقم گندم در CRD
// ================================================================
test('کتاب پیغمبری: مثال ۱-۳ (طرح کاملاً تصادفی CRD، ص ۳۲)', () => {
  const crd = SAMPLE_DATA.CRD;
  const res = StatsEngine.crdAnova(crd.data, ['Yield'], crd.config).Yield;

  assert.ok(close(res.cf!, 432.0), `CF ${res.cf} ≠ 432`);
  assert.ok(close(res.grandTotal!, 72.0), `Grand Total ${res.grandTotal} ≠ 72`);
  assert.ok(close(res.grandMean!, 6.0), `Grand Mean ${res.grandMean} ≠ 6.0`);

  const tr = rowBy(res, 'تیمار');
  const er = rowBy(res, 'خطا');
  const tot = rowBy(res, 'کل');

  assert.equal(tr.df, 3, 'df تیمار باید ۳ باشد (t - 1 = 4 - 1 = 3)');
  assert.equal(er.df, 8, 'df خطا باید ۸ باشد (t(r - 1) = 4(3 - 1) = 8)');
  assert.equal(tot.df, 11, 'df کل باید ۱۱ باشد (rt - 1 = 12 - 1 = 11)');

  assert.ok(close(tr.ss, 42.0), `SS تیمار ${tr.ss} ≠ 42.0`);
  assert.ok(close(er.ss, 20.0), `SS خطا ${er.ss} ≠ 20.0`);
  assert.ok(close(tot.ss, 62.0), `SS کل ${tot.ss} ≠ 62.0`);

  assert.ok(close(tr.ms, 14.0), `MS تیمار ${tr.ms} ≠ 14.0`);
  assert.ok(close(er.ms, 2.5), `MS خطا ${er.ms} ≠ 2.5`);
  assert.ok(close(tr.fCalc, 5.60, 0.05), `F محاسبه‌شده ${tr.fCalc} ≠ 5.60`);
  assert.equal(tr.significance, '*', 'در سطح ۵٪ باید معنی‌دار (*) باشد (F=5.60 > 4.07)');
});

// ================================================================
// ۲) مثال ۳-۲ کتاب (ص ۴۳): CRD با تکرارهای نامساوی (گلرنگ)
// ================================================================
test('کتاب پیغمبری: مثال ۳-۲ (CRD با تکرارهای نامساوی، ص ۴۳)', () => {
  const crdUnb = CRD_UNBALANCED_SAMPLE;
  const res = StatsEngine.crdAnova(crdUnb.data, ['OilPct'], crdUnb.config).OilPct;

  assert.ok(close(res.cf!, 432.0), `CF ${res.cf} ≠ 432`);
  assert.ok(close(res.grandTotal!, 72.0), `Grand Total ${res.grandTotal} ≠ 72`);

  const tr = rowBy(res, 'تیمار');
  const er = rowBy(res, 'خطا');
  const tot = rowBy(res, 'کل');

  assert.equal(tr.df, 3, 'df تیمار ۳');
  assert.equal(er.df, 8, 'df خطا ۸');
  assert.equal(tot.df, 11, 'df کل ۱۱');

  assert.ok(close(tr.ss, 127.5), `SS تیمار ${tr.ss} ≠ 127.5`);
  assert.ok(close(er.ss, 10.5), `SS خطا ${er.ss} ≠ 10.5`);
  assert.ok(close(tot.ss, 138.0), `SS کل ${tot.ss} ≠ 138.0`);

  assert.ok(close(tr.ms, 42.5), `MS تیمار ${tr.ms} ≠ 42.5`);
  assert.ok(close(tr.fCalc, 32.38, 0.5), `F محاسبه‌شده ${tr.fCalc} ≠ 32.38`);
  assert.equal(tr.significance, '**', 'در سطح ۱٪ بسیار معنی‌دار (**) است');
});

// ================================================================
// ۳) مثال ۱-۴ کتاب (ص ۹۱): مقایسه عملکرد سه رقم جو در RCBD
// ================================================================
test('کتاب پیغمبری: مثال ۱-۴ (طرح بلوک‌های کامل تصادفی RCBD، ص ۹۱)', () => {
  const rcbd = SAMPLE_DATA.RCBD;
  const res = StatsEngine.rcbdAnova(rcbd.data, ['Yield'], rcbd.config).Yield;

  assert.ok(close(res.cf!, 42.25), `CF ${res.cf} ≠ 42.25`);
  assert.ok(close(res.grandTotal!, 19.5), `Grand Total ${res.grandTotal} ≠ 19.5`);
  assert.ok(close(res.grandMean!, 2.167, 0.05), `Grand Mean ${res.grandMean} ≠ 2.167`);

  const tr = rowBy(res, 'تیمار');
  const bl = rowBy(res, 'بلوک');
  const er = rowBy(res, 'خطا');
  const tot = rowBy(res, 'کل');

  assert.equal(bl.df, 2, 'df بلوک r - 1 = 2');
  assert.equal(tr.df, 2, 'df تیمار t - 1 = 2');
  assert.equal(er.df, 4, 'df خطا (t-1)(r-1) = 4');
  assert.equal(tot.df, 8, 'df کل rt - 1 = 8');

  // مقدار تحلیلی دقیق SS کل برابر ۲.۹۶ (در متن کتاب به اشتباه ۴۵.۳۹ به جای ۴۵.۲۱ نوشته شده که منجر به ۳.۱۴ شده بود)
  assert.ok(close(bl.ss, 0.26, 0.05), `SS بلوک ${bl.ss}`);
  assert.ok(close(tr.ss, 2.54, 0.05), `SS تیمار ${tr.ss}`);
  assert.ok(close(tot.ss, 2.96, 0.05), `SS کل ${tot.ss}`);

  assert.ok(close(tr.fCalc, 31.75, 0.5), `F تیمار ${tr.fCalc} در حالت تحلیلی برابر ۳۱.۷۵ است`);
  assert.equal(tr.significance, '**', 'تیمار در سطح ۱٪ بسیار معنی‌دار (**) است');

  const ph = StatsEngine.postHoc(rcbd.data, 'Yield', res, 'DUNCAN', rcbd.config);
  assert.equal(ph.groups.length, 3);
  assert.equal(ph.groups[0].name, 'رقم C', 'بالاترین میانگین رقم C است');
});

// ================================================================
// ۴) مثال ۱-۵ کتاب (ص ۱۳۰): مربع لاتین ۴×۴ ارقام گندم
// ================================================================
test('کتاب پیغمبری: مثال ۱-۵ (طرح مربع لاتین ۴×۴، ص ۱۳۰)', () => {
  const lsd = SAMPLE_DATA.LSD;
  const res = StatsEngine.lsdAnova(lsd.data, ['Yield'], lsd.config).Yield;

  assert.ok(close(res.cf!, 1747.24, 0.1), `CF ${res.cf} ≠ 1747.24`);
  assert.ok(close(res.grandTotal!, 167.2, 0.1), `Grand Total ${res.grandTotal} ≠ 167.2`);
  assert.ok(close(res.grandMean!, 10.45, 0.05), `Grand Mean ${res.grandMean} ≠ 10.45`);

  const row = rowBy(res, 'ردیف');
  const col = rowBy(res, 'ستون');
  const tr = rowBy(res, 'تیمار');
  const er = rowBy(res, 'خطا');
  const tot = rowBy(res, 'کل');

  assert.equal(row.df, 3);
  assert.equal(col.df, 3);
  assert.equal(tr.df, 3);
  assert.equal(er.df, 6, 'df خطا (r-1)(r-2) = 3×2 = 6');
  assert.equal(tot.df, 15);

  assert.ok(close(row.ss, 1.95, 0.1), `SS ردیف ${row.ss} ≠ 1.95`);
  assert.ok(close(col.ss, 6.80, 0.1), `SS ستون ${col.ss} ≠ 6.80`);
  assert.ok(close(tr.ss, 78.93, 0.1), `SS تیمار ${tr.ss} ≠ 78.93`);
  assert.ok(close(er.ss, 2.72, 0.1), `SS خطا ${er.ss} ≠ 2.72`);
  assert.ok(close(tot.ss, 90.40, 0.1), `SS کل ${tot.ss} ≠ 90.40`);

  assert.ok(close(row.fCalc, 1.44, 0.1), `F ردیف ${row.fCalc} ≠ 1.44`);
  assert.equal(row.significance, 'ns');

  assert.ok(close(col.fCalc, 5.04, 0.1), `F ستون ${col.fCalc} ≠ 5.04`);
  assert.equal(col.significance, '*');

  assert.ok(close(tr.fCalc, 58.03, 1.0), `F تیمار ${tr.fCalc} ≠ 58`);
  assert.equal(tr.significance, '**');

  assert.ok(close(res.cv!, 6.42, 0.2), `ضریب تغییرات CV ${res.cv}% ≠ 6.42%`);
});

// ================================================================
// ۵) مثال ۲-۸ کتاب (ص ۲۰۹): فاکتوریل ۲×۲ نیتروژن و عمق شخم بر چغندرقند
// ================================================================
test('کتاب پیغمبری: مثال ۲-۸ (آزمایش فاکتوریل ۲×۲ چغندرقند، ص ۲۰۹)', () => {
  const fac = SAMPLE_DATA.FACTORIAL;
  const res = StatsEngine.factorialAnova(fac.data, ['RootYield'], fac.config).RootYield;

  assert.ok(close(res.cf!, 41310.56, 0.1), `CF ${res.cf} ≠ 41310.56`);
  assert.ok(close(res.grandTotal!, 813.0, 0.1), `Grand Total ${res.grandTotal} ≠ 813.0`);

  const A = rowBy(res, 'فاکتور A');
  const B = rowBy(res, 'فاکتور B');
  const AB = rowBy(res, 'A×B');
  const tot = rowBy(res, 'کل');

  assert.equal(A.df, 1, 'df فاکتور A باید ۱ باشد');
  assert.equal(B.df, 1, 'df فاکتور B باید ۱ باشد');
  assert.equal(AB.df, 1, 'df اثر متقابل AB باید ۱ باشد');
  assert.equal(tot.df, 15, 'df کل باید ۱۵ باشد');

  assert.ok(close(A.ss, 272.25, 0.1), `SSA ${A.ss} ≠ 272.25`);
  assert.ok(close(B.ss, 19.36, 0.1), `SSB ${B.ss} ≠ 19.36`);
  assert.ok(close(AB.ss, 1.10, 0.1), `SSAB ${AB.ss} ≠ 1.10`);
  assert.ok(close(tot.ss, 390.24, 0.1), `SS کل ${tot.ss} ≠ 390.24`);

  assert.equal(A.significance, '**', 'عامل نیتروژن بسیار معنی‌دار است');
});

// ================================================================
// ۶) مثال ۱-۱۱ کتاب (ص ۳۱۸): کرت‌های خرد شده (تاریخ کاشت و رقم)
// ================================================================
test('کتاب پیغمبری: مثال ۱-۱۱ (کرت‌های خرد شده Split-Plot، ص ۳۱۸)', () => {
  const sp = SAMPLE_DATA.SPLIT_PLOT;
  const res = StatsEngine.splitPlotAnova(sp.data, ['Yield'], sp.config).Yield;

  assert.ok(close(res.cf!, 4355.56, 0.1), `CF ${res.cf} ≠ 4355.56`);
  assert.ok(close(res.grandTotal!, 280.0, 0.1), `Grand Total ${res.grandTotal} ≠ 280.0`);
  assert.ok(close(res.grandMean!, 15.56, 0.05), `Grand Mean ${res.grandMean} ≠ 15.56`);

  const rep = rowBy(res, 'تکرار');
  const A = rowBy(res, 'عامل اصلی');
  const Ea = rowBy(res, 'خطای الف');
  const B = rowBy(res, 'عامل فرعی');
  const AB = rowBy(res, 'A×B');
  const Eb = rowBy(res, 'خطای ب');
  const tot = rowBy(res, 'کل');

  assert.equal(rep.df, 2, 'df تکرار = ۲');
  assert.equal(A.df, 2, 'df عامل اصلی = ۲');
  assert.equal(Ea.df, 4, 'df خطای الف = ۴');
  assert.equal(B.df, 1, 'df عامل فرعی = ۱');
  assert.equal(AB.df, 2, 'df اثر متقابل = ۲');
  assert.equal(Eb.df, 6, 'df خطای ب = ۶');
  assert.equal(tot.df, 17, 'df کل = ۱۷');

  assert.ok(close(rep.ss, 5.44, 0.1), `SS تکرار ${rep.ss} ≠ 5.44`);
  assert.ok(close(A.ss, 123.11, 0.2), `SSA ${A.ss} ≠ 123.11`);
  assert.ok(close(B.ss, 186.89, 0.2), `SSB ${B.ss} ≠ 186.89`);
  assert.ok(close(tot.ss, 342.44, 0.2), `SST تحلیلی دقیق ۳۴۲.۴۴`);

  assert.equal(A.significance, '**');
  assert.equal(B.significance, '**');
});

// ================================================================
// ۷) برآورد داده گمشده در RCBD با فرمول یتس (ص ۹۴ کتاب)
// ================================================================
test('کتاب پیغمبری: برآورد داده گمشده در RCBD با فرمول یتس (ص ۹۴)', () => {
  const rcbdData = JSON.parse(JSON.stringify(SAMPLE_DATA.RCBD.data));
  rcbdData[4].values.Yield = ''; // حذف مقدار دومین رقم در بلوک دوم

  const res = StatsEngine.rcbdAnova(rcbdData, ['Yield'], SAMPLE_DATA.RCBD.config).Yield;
  assert.ok(res.missingPlot, 'باید داده گمشده را تشخیص و برآورد کند');
  assert.ok(res.missingPlot.estimatedValue > 0, 'مقدار برآورد باید مثبت باشد');
  const er = rowBy(res, 'خطا');
  assert.equal(er.df, 3, 'درجه آزادی خطا باید ۱ واحد کسر شود (4 - 1 = 3)');
});

// ================================================================
// ۸) مقایسه‌های گروهی ارتوگونال (ص ۱۷۱ کتاب)
// ================================================================
test('کتاب پیغمبری: مقایسه‌های گروهی ارتوگونال (بخش هفتم، ص ۱۷۱)', () => {
  const crd = SAMPLE_DATA.CRD;
  const contrasts = [
    { name: 'C1: رقم A در برابر بقیه (3A vs B+C+D)', coeffs: { 'رقم A': 3, 'رقم B': -1, 'رقم C': -1, 'رقم D': -1 } },
    { name: 'C2: رقم B در برابر C و D (2B vs C+D)', coeffs: { 'رقم A': 0, 'رقم B': 2, 'رقم C': -1, 'رقم D': -1 } },
    { name: 'C3: رقم C در برابر D (C vs D)', coeffs: { 'رقم A': 0, 'رقم B': 0, 'رقم C': 1, 'رقم D': -1 } },
  ];

  const results = StatsEngine.calculateContrasts(crd.data, 'Yield', contrasts, 2.5, 8, 3);
  assert.equal(results.length, 3);
  const sumSS = results.reduce((s, c) => s + c.ss, 0);
  assert.ok(close(sumSS, 42.0, 0.01), `مجموع SS کنتراست‌های متعامد ${sumSS} باید برابر SS تیمار (42.0) باشد`);
});
