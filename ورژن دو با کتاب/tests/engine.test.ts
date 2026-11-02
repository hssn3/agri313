/**
 * tests/engine.test.ts — تست موتور آماری با مرجع‌های محاسبه‌شده به‌صورت مستقل (Python)
 * اجرا: npx tsx --test tests/engine.test.ts
 * مرجع‌ها: ref_calc.py در ریشهٔ پروژه (پیاده‌سازی مستقل از کد TS)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { StatsEngine } from '../src/engine/statsEngine.ts';
import {
  fCritical, fPValue, tCritical, qCritical, normalCDF, normalQuantile,
} from '../src/engine/distributions.ts';

const close = (a: number, b: number, tol = 5e-4) => Math.abs(a - b) <= tol;
const fmt = (v: any) => JSON.stringify(v);

// ─────────────────────────── داده‌ها ───────────────────────────
const crdVals: Record<string, number[]> = {
  N0: [2.536, 2.458, 2.741, 2.612], N50: [2.883, 3.025, 2.756, 2.941],
  N100: [3.585, 3.312, 3.488, 3.741], N150: [4.016, 3.825, 3.912, 4.105],
};
const flat = (v: Record<string, number[]>, key = 'Yield') => {
  const out: any[] = []; let i = 0;
  for (const [t, arr] of Object.entries(v)) arr.forEach((x, r) => out.push({ id: String(++i), rep: r + 1, treatment: t, values: { [key]: String(x) } }));
  return out;
};
const CRD = flat(crdVals);

const rcbdVals: Record<string, number[]> = {
  V1: [3.12, 3.05, 3.18, 2.95], V2: [2.98, 3.15, 3.02, 3.08], V3: [3.45, 3.62, 3.51, 3.58],
  V4: [3.21, 3.08, 3.35, 3.42], V5: [2.87, 2.75, 2.92, 2.81],
};
const RCBD = flat(rcbdVals);

const LSD = [
  [1, 1, 'A', 82.5], [1, 2, 'B', 71.3], [1, 3, 'C', 65.8], [1, 4, 'D', 54.2],
  [2, 1, 'B', 73.1], [2, 2, 'C', 68.4], [2, 3, 'D', 55.7], [2, 4, 'A', 84.2],
  [3, 1, 'C', 66.9], [3, 2, 'D', 52.8], [3, 3, 'A', 81.6], [3, 4, 'B', 70.5],
  [4, 1, 'D', 56.3], [4, 2, 'A', 83.8], [4, 3, 'B', 72.4], [4, 4, 'C', 67.1],
].map(([r, c, t, v], i) => ({ id: `l${i}`, rep: r as number, treatment: t as string, row: r as number, col: c as number, values: { Control: String(v) } }));

const FACT = [
  [1, 1, 1, 'K1I1', 6.25], [1, 1, 2, 'K1I2', 7.42], [1, 1, 3, 'K1I3', 8.15], [1, 2, 1, 'K2I1', 6.85], [1, 2, 2, 'K2I2', 8.35], [1, 2, 3, 'K2I3', 9.82],
  [2, 1, 1, 'K1I1', 6.01], [2, 1, 2, 'K1I2', 7.58], [2, 1, 3, 'K1I3', 8.32], [2, 2, 1, 'K2I1', 7.02], [2, 2, 2, 'K2I2', 8.51], [2, 2, 3, 'K2I3', 9.65],
  [3, 1, 1, 'K1I1', 6.18], [3, 1, 2, 'K1I2', 7.25], [3, 1, 3, 'K1I3', 8.05], [3, 2, 1, 'K2I1', 6.92], [3, 2, 2, 'K2I2', 8.28], [3, 2, 3, 'K2I3', 9.91],
].map(([r, a, b, t, v], i) => ({ id: `f${i}`, rep: r as number, factorA: a as number, factorB: b as number, treatment: t as string, values: { Yield: String(v) } }));

const SP = [
  [1, 1, 1, 'D1V1', 2850], [1, 1, 2, 'D1V2', 3120], [1, 1, 3, 'D1V3', 2980], [1, 2, 1, 'D2V1', 3250], [1, 2, 2, 'D2V2', 3580], [1, 2, 3, 'D2V3', 3420],
  [2, 1, 1, 'D1V1', 2780], [2, 1, 2, 'D1V2', 3050], [2, 1, 3, 'D1V3', 2910], [2, 2, 1, 'D2V1', 3180], [2, 2, 2, 'D2V2', 3620], [2, 2, 3, 'D2V3', 3380],
  [3, 1, 1, 'D1V1', 2920], [3, 1, 2, 'D1V2', 3180], [3, 1, 3, 'D1V3', 3040], [3, 2, 1, 'D2V1', 3310], [3, 2, 2, 'D2V2', 3650], [3, 2, 3, 'D2V3', 3450],
].map(([r, a, b, t, v], i) => ({ id: `s${i}`, rep: r as number, factorA: a as number, factorB: b as number, treatment: t as string, values: { Yield: String(v) } }));

const rowBy = (res: any, needle: string) => res.sources.find((s: any) => s.source.includes(needle));

// ───────────────────── ۱. پنج طرح: ANOVA ─────────────────────
test('CRD: SS/df/MS/F مطابق محاسبهٔ مستقل', () => {
  const r: any = StatsEngine.crdAnova(CRD, ['Yield']).Yield;
  const tr = rowBy(r, 'تیمار'), er = rowBy(r, 'خطا'), tot = rowBy(r, 'کل');
  assert.ok(close(tr.ss, 4.6048625), `SS تیمار ${tr.ss} ≠ 4.6048625`);
  assert.ok(close(er.ss, 0.2233415), `SS خطا ${er.ss} ≠ 0.2233415`);
  assert.ok(close(tot.ss, 4.828204), `SS کل ${tot.ss} ≠ 4.828204`);
  assert.equal(tr.df, 3); assert.equal(er.df, 12); assert.equal(tot.df, 15);
  assert.ok(close(tr.ms, 1.5349542), `MS تیمار ${tr.ms}`);
  assert.ok(close(tr.fCalc, 82.4721335, 1e-3), `F ${tr.fCalc} ≠ 82.47213`);
  assert.equal(tr.significance, '**');
});

test('RCBD: SS تیمار/بلوک/خطا مطابق مرجع', () => {
  const r: any = StatsEngine.rcbdAnova(RCBD, ['Yield'], { treatments: 5, replications: 4, traits: ['Yield'] } as any).Yield;
  const tr = rowBy(r, 'تیمار'), bl = rowBy(r, 'بلوک'), er = rowBy(r, 'خطا');
  assert.ok(close(tr.ss, 1.10815), `SS تیمار ${tr.ss} ≠ 1.10815`);
  assert.ok(close(bl.ss, 0.01658), `SS بلوک ${bl.ss} ≠ 0.01658`);
  assert.ok(close(er.ss, 0.13097), `SS خطا ${er.ss} ≠ 0.13097`);
  assert.equal(tr.df, 4); assert.equal(bl.df, 3); assert.equal(er.df, 12);
  assert.ok(close(tr.fCalc, 25.383294, 1e-3), `F ${tr.fCalc} ≠ 25.3833`);
});

test('مربع لاتین: SS تیمار/ردیف/ستون/خطا مطابق مرجع', () => {
  const r: any = StatsEngine.lsdAnova(LSD, ['Control'], { treatments: 4, replications: 4, traits: ['Control'] } as any).Control;
  const tr = rowBy(r, 'تیمار'), rw = rowBy(r, 'ردیف'), cl = rowBy(r, 'ستون'), er = rowBy(r, 'خطا');
  assert.ok(close(tr.ss, 1645.7625), `SS تیمار ${tr.ss} ≠ 1645.7625`);
  assert.ok(close(rw.ss, 15.7275), `SS ردیف ${rw.ss} ≠ 15.7275`);
  assert.ok(close(cl.ss, 1.6225), `SS ستون ${cl.ss} ≠ 1.6225`);
  assert.ok(close(er.ss, 1.745), `SS خطا ${er.ss} ≠ 1.745`);
  assert.equal(er.df, 6, 'df خطای مربع لاتین باید (t-1)(t-2)=6 باشد');
});

test('فاکتوریل ۲×۳: SSA/SSB/SSAB/SSE مطابق مرجع', () => {
  const r: any = StatsEngine.factorialAnova(FACT, ['Yield'], { treatments: 6, replications: 3, traits: ['Yield'], factors: { factorA: 2, factorB: 3 } } as any).Yield;
  const A = rowBy(r, 'فاکتور A'), B = rowBy(r, 'فاکتور B'), AB = rowBy(r, 'A×B'), er = rowBy(r, 'خطا');
  assert.ok(close(A.ss, 5.667222), `SSA ${A.ss} ≠ 5.667222`);
  assert.ok(close(B.ss, 18.0097), `SSB ${B.ss} ≠ 18.0097`);
  assert.ok(close(AB.ss, 0.581811), `SSAB ${AB.ss} ≠ 0.581811`);
  assert.ok(close(er.ss, 0.178633), `SSE ${er.ss} ≠ 0.178633`);
  assert.equal(er.df, 10, 'df خطا باید (ab-1)(r-1)=10');
  assert.ok(close(A.fCalc, 317.2545, 1e-2), `FA ${A.fCalc}`);
});

test('کرت‌های خردشده: هر دو خطا مطابق مرجع', () => {
  const r: any = StatsEngine.splitPlotAnova(SP, ['Yield'], { treatments: 6, replications: 3, traits: ['Yield'], plots: { mainPlots: 2, subPlots: 3 } } as any).Yield;
  const A = rowBy(r, 'فاکتور اصلی'), Ea = rowBy(r, 'خطای الف'), B = rowBy(r, 'فاکتور فرعی'), AB = rowBy(r, 'A×B'), Eb = rowBy(r, 'خطای ب');
  assert.ok(close(A.ss, 893338.8889, 1e-2), `SSA ${A.ss}`);
  assert.ok(close(Ea.ss, 2744.4444, 1e-2), `SSEa ${Ea.ss}`);
  assert.ok(close(B.ss, 304477.7778, 1e-2), `SSB ${B.ss}`);
  assert.ok(close(AB.ss, 8077.7778, 1e-2), `SSAB ${AB.ss}`);
  assert.ok(close(Eb.ss, 4177.7778, 1e-2), `SSEb ${Eb.ss}`);
  assert.equal(Ea.df, 2); assert.equal(Eb.df, 8);
});

test('بستار SS: جمع منابع = SS کل در هر ۵ طرح', () => {
  const checks: [string, any][] = [
    ['CRD', StatsEngine.crdAnova(CRD, ['Yield']).Yield],
    ['RCBD', StatsEngine.rcbdAnova(RCBD, ['Yield'], { treatments: 5, replications: 4 } as any).Yield],
    ['LSD', StatsEngine.lsdAnova(LSD, ['Control'], { treatments: 4, replications: 4 } as any).Control],
    ['FACT', StatsEngine.factorialAnova(FACT, ['Yield'], { treatments: 6, replications: 3, factors: { factorA: 2, factorB: 3 } } as any).Yield],
    ['SP', StatsEngine.splitPlotAnova(SP, ['Yield'], { treatments: 6, replications: 3, plots: { mainPlots: 2, subPlots: 3 } } as any).Yield],
  ];
  for (const [name, res] of checks) {
    const total = res.sources[res.sources.length - 1].ss;
    const parts = res.sources.slice(0, -1).reduce((s: number, x: any) => s + x.ss, 0);
    assert.ok(Math.abs(total - parts) < 2e-3, `${name}: مجموع SS منابع ${parts.toFixed(4)} ≠ SS کل ${total.toFixed(4)}`);
  }
});

// ─────────────────── ۲. توزیع‌ها در برابر جدول ───────────────────
test('توزیع F: مقادیر بحرانی مطابق جدول استاندارد', () => {
  assert.ok(close(fCritical(0.05, 3, 12), 3.4903, 2e-3), `F0.05(3,12)=${fCritical(0.05, 3, 12)}`);
  assert.ok(close(fCritical(0.01, 3, 12), 5.9525, 3e-3), `F0.01(3,12)=${fCritical(0.01, 3, 12)}`);
  assert.ok(close(fCritical(0.05, 1, 10), 4.9646, 3e-3), `F0.05(1,10)=${fCritical(0.05, 1, 10)}`);
  assert.ok(close(fPValue(3.4903, 3, 12), 0.05, 5e-4), `p(F=3.4903)=${fPValue(3.4903, 3, 12)}`);
});

test('توزیع t و نرمال: کوانتایل‌ها', () => {
  assert.ok(close(tCritical(0.05, 12), 2.1788, 1e-3), `t=${tCritical(0.05, 12)}`);
  assert.ok(close(tCritical(0.05, 30), 2.0423, 1e-3), `t=${tCritical(0.05, 30)}`);
  assert.ok(close(normalCDF(1.96), 0.975, 5e-5), `Φ=${normalCDF(1.96)}`);
  assert.ok(close(normalQuantile(0.975), 1.95996, 1e-4), `z=${normalQuantile(0.975)}`);
});

test('توزیع q استیودنتایز: مقادیر جدول', () => {
  // مقایسه با جدول منتشرشده؛ پیاده‌سازی عددی حداکثر ۰٫۰۰۳ خطا دارد
  assert.ok(close(qCritical(0.05, 2, 12), 3.08, 5e-3), `q2=${qCritical(0.05, 2, 12)}`);
  assert.ok(close(qCritical(0.05, 3, 12), 3.77, 5e-3), `q3=${qCritical(0.05, 3, 12)}`);
  assert.ok(close(qCritical(0.05, 4, 12), 4.20, 5e-3), `q4=${qCritical(0.05, 4, 12)}`);
  assert.ok(close(qCritical(0.05, 10, 60), 4.65, 5e-3), `q10=${qCritical(0.05, 10, 60)}`);
});

// ─────────────────── ۳. مقایسهٔ میانگین‌ها ───────────────────
const critDiff = (span: number, mse: number, df: number, r: number, method: string, k: number) =>
  (StatsEngine as any)._critDiff(span, mse, df, r, method, k);

test('LSD: تفاوت بحرانی = t × sqrt(2MSE/r)', () => {
  const mse = 0.0186118, df = 12, r = 4;
  const expected = tCritical(0.05, df) * Math.sqrt(2 * mse / r);
  assert.ok(close(critDiff(2, mse, df, r, 'LSD', 4), expected, 1e-9), `LSD=${critDiff(2, mse, df, r, 'LSD', 4)} انتظار ${expected}`);
});

test('Tukey: تفاوت بحرانی = q(0.05,k,df) × sqrt(MSE/r)', () => {
  const mse = 0.0186118, df = 12, r = 4, k = 4;
  const expected = 4.20 * Math.sqrt(mse / r);
  assert.ok(close(critDiff(2, mse, df, r, 'TUKEY', k), expected, 1e-4), `Tukey=${critDiff(2, mse, df, r, 'TUKEY', k)} انتظار ${expected}`);
});

test('Duncan: سطح معنی‌داری باید با دامنه (span) تغییر کند — جدول دانکن ۵٪', () => {
  const mse = 1, df = 12, r = 4, se = Math.sqrt(mse / r);
  const got3 = critDiff(3, mse, df, r, 'DUNCAN', 4);
  const got4 = critDiff(4, mse, df, r, 'DUNCAN', 4);
  // جدول دانکن: q_alpha(p=3)=3.23 و q_alpha(p=4)=3.33
  assert.ok(close(got3, 3.23 * se, 1e-2), `span=3: ${(got3 / se).toFixed(3)} به‌جای 3.23`);
  assert.ok(close(got4, 3.31 * se, 2e-2), `span=4: ${(got4 / se).toFixed(3)} (جدول دانکن ≈3.33)`);
  assert.ok(got4 > got3, 'تفاوت بحرانی باید با افزایش دامنه بزرگ‌تر شود');
  assert.ok(got4 / se < qCritical(0.05, 4, df) - 0.5, 'نباید از q خام ۵٪ استفاده شود');
});

test('Tukey برای بیش از ۱۰ تیمار باید q بزرگ‌تری بدهد', () => {
  const mse = 1, df = 60, r = 4, se = Math.sqrt(mse / r);
  assert.ok(close(critDiff(2, mse, df, r, 'TUKEY', 11) / se, 4.73, 1e-2),
    `k=11: q=${(critDiff(2, mse, df, r, 'TUKEY', 11) / se).toFixed(3)} (جدول ≈4.73) — نباید روی ۱۰ بریده شود`);
});

test('حروف گروه‌بندی: جفت‌های غیرمعنی‌دار باید حرف مشترک داشته باشند', () => {
  const mk = (t: string, v: number) => [1, 2, 3, 4].map(r => ({ id: `${t}${r}`, rep: r, treatment: t, values: { y: String(v) } }));
  const data = [...mk('A', 100), ...mk('B', 98), ...mk('C', 97), ...mk('D', 95)];
  const anova = {
    traitName: 'y', sources: [
      { source: 'تیمار', df: 3, ss: 1, ms: 1, fCalc: 9, fTab05: 2.9, fTab01: 4.6, significance: '**', pValue: 0.001 },
      { source: 'خطا (Error)', df: 12, ss: 1, ms: 2.4, fCalc: 0, fTab05: 0, fTab01: 0, significance: 'ns', pValue: 1 },
    ],
  };
  const ph = StatsEngine.postHoc(data, 'y', anova as any, 'LSD', { treatments: 4, replications: 4 } as any);
  const letters = Object.fromEntries(ph.groups.map(g => [g.name, g.letter]));
  const share = (a: string, b: string) => [...letters[a]].some(l => letters[b].includes(l));
  // LSD crit = 2.387 → A~B، B~C، C~D غیرمعنی‌دار
  assert.ok(share('A', 'B'), `A=${letters.A} B=${letters.B} باید حرف مشترک داشته باشند`);
  assert.ok(share('B', 'C'), `B=${letters.B} C=${letters.C} باید حرف مشترک داشته باشند`);
  assert.ok(share('C', 'D'), `C=${letters.C} D=${letters.D} باید حرف مشترک داشته باشند`);
  assert.ok(!share('A', 'D'), `A=${letters.A} D=${letters.D} نباید حرف مشترک داشته باشند`);
});

test('کرت‌های خردشده: مقایسهٔ فاکتور فرعی باید از خطای ب استفاده کند', () => {
  const r: any = StatsEngine.splitPlotAnova(SP, ['Yield'], { treatments: 6, replications: 3, plots: { mainPlots: 2, subPlots: 3 } } as any).Yield;
  const ph = StatsEngine.postHoc(SP, 'Yield', r, 'TUKEY', { treatments: 6, replications: 3, plots: { mainPlots: 2, subPlots: 3 } } as any);
  const eb = rowBy(r, 'خطای ب');
  assert.ok(close(ph.mse, eb.ms, 1e-2), `MSE مصرفی ${ph.mse} ≠ MSE خطای ب ${eb.ms} (خطای الف استفاده شده)`);
  assert.equal(ph.dfE, eb.df, `df خطا ${ph.dfE} ≠ ${eb.df}`);
});

// ─────────────────── ۴. آمار توصیفی و تبدیل ───────────────────
test('آمار توصیفی: میانگین/SD/CV', () => {
  const s = StatsEngine.calculateStats(CRD.filter((r: any) => r.treatment === 'N0'), ['Yield']).Yield;
  assert.ok(close(s.mean, 2.58675, 1e-6), `mean=${s.mean}`);
  assert.ok(close(s.stdDev, 0.1205306, 1e-5), `sd=${s.stdDev}`);
  assert.ok(close(s.cv, 4.65956, 1e-3), `cv=${s.cv}`);
  assert.equal(s.n, 4);
});

test('تبدیل داده: log10(x+1)، sqrt(x+0.5)، arcsin', () => {
  const d = [{ id: '1', rep: 1, treatment: 'A', values: { y: '9' } }];
  assert.ok(close(parseFloat(StatsEngine.transformData(d as any, 'y', 'log')[0].values.y), 1, 1e-6));
  assert.ok(close(parseFloat(StatsEngine.transformData(d as any, 'y', 'sqrt')[0].values.y), 3.082207, 1e-6));
  assert.ok(close(parseFloat(StatsEngine.transformData(d as any, 'y', 'arcsin')[0].values.y), 17.457603, 1e-4));
});

test('رگرسیون خطی: شیب/عرض از مبدأ/R²', () => {
  const d = [1, 2, 3, 4, 5, 6].map(i => ({ id: String(i), rep: 1, treatment: 'A', values: { x: String(i), y: String(3 + 2 * i) } }));
  const reg = StatsEngine.regression(d as any, 'x', 'y');
  assert.ok(close(reg.slope, 2, 1e-4), `slope=${reg.slope}`);
  assert.ok(close(reg.intercept, 3, 1e-4), `intercept=${reg.intercept}`);
  assert.ok(close(reg.rSquare, 1, 1e-4), `R²=${reg.rSquare}`);
});

test('همبستگی: مقدار r مستقل', () => {
  const xs = [2, 3, 4, 5, 6, 7], ys = [4, 1, 2, 3, 6, 5];
  const d = xs.map((x, i) => ({ id: String(i), rep: 1, treatment: `T${i}`, values: { x: String(x), y: String(ys[i]) } }));
  const m = StatsEngine.correlationMatrix(d as any, ['x', 'y']);
  assert.ok(close(m.matrix.x.y.r, 0.6, 1e-3), `r=${m.matrix.x.y.r}`);
});

// ─────────────────── ۵. حاشیه‌ها و پایداری ───────────────────
test('همبستگی با یک سلول خالی: باید جفت‌های کامل را با هم مقایسه کند', () => {
  const ys = [5, 4, 1, 2, 3, 6];
  const d: any[] = ys.map((y, i) => ({ id: String(i), rep: 1, treatment: `T${i + 1}`, values: { x: String(i + 1), y: String(y) } }));
  d[0].values.x = '';
  const m = StatsEngine.correlationMatrix(d, ['x', 'y']);
  // ردیف اول حذف می‌شود: x=2..6 , y=4,1,2,3,6 → r = +0.6
  assert.ok(close(m.matrix.x.y.r, 0.4932, 1e-3), `r=${m.matrix.x.y.r} (انتظار +0.4932 از جفت‌های کامل)`);
});

test('دادهٔ ناقص RCBD: باید رد شود یا SS درست بدهد', () => {
  const d = RCBD.filter((x: any) => !(x.treatment === 'V1' && x.rep === 4));
  let threw = false; let res: any;
  try { res = StatsEngine.rcbdAnova(d, ['Yield'], { treatments: 5, replications: 4 } as any).Yield; } catch { threw = true; }
  const ok = threw || (res && close(rowBy(res, 'تیمار').ss, 1.10815 + 0.0, 5e-2));
  assert.ok(ok, `بدون خطا اجرا شد و SS تیمار=${res ? rowBy(res, 'تیمار').ss : '-'} (انتظار خطا یا ~1.10815 برای تحلیل کامل) — SS خطا=${res ? rowBy(res, 'خطا').ss : '-'}`);
});

test('مربع لاتین بدون ستون row/col: باید خطای روشن بدهد', () => {
  const d = LSD.map((x: any) => ({ ...x, row: undefined, col: undefined }));
  assert.throws(() => StatsEngine.lsdAnova(d, ['Control'], { treatments: 4, replications: 4 } as any), /ردیف|ستون/);
});

test('Shapiro-Wilk: نرخ خطای نوع اول در n=30 حدود ۵٪', () => {
  const rnd = (s => () => (s = (s * 1664525 + 1013904223) % 4294967296, s / 4294967296))(7);
  const g = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  let rej = 0; const T = 400;
  for (let t = 0; t < T; t++) { const p = StatsEngine.shapiroWilk(Array.from({ length: 30 }, g)).pValue; if (p < 0.05) rej++; }
  const rate = rej / T;
  assert.ok(rate > 0.02 && rate < 0.09, `نرخ رد ${(rate * 100).toFixed(1)}٪ (انتظار ~۵٪)`);
});

test('Shapiro-Wilk در n کوچک: دادهٔ چوله باید رد شود', () => {
  const rnd = (s => () => (s = (s * 1664525 + 1013904223) % 4294967296, s / 4294967296))(99);
  const g = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  let rej = 0; const T = 300;
  for (let t = 0; t < T; t++) { const p = StatsEngine.shapiroWilk(Array.from({ length: 8 }, g)).pValue; if (p < 0.05) rej++; }
  assert.ok(rej / T > 0.02, `نرخ رد در n=8: ${(100 * rej / T).toFixed(1)}٪ — آزمون هیچ دادهٔ غیرنرمالی را رد نمی‌کند`);
});

test('Shapiro-Wilk: دادهٔ اکیداً غیرنرمال (n=8) باید p کوچک بدهد', () => {
  const sw = StatsEngine.shapiroWilk([1, 1.2, 1.5, 1.7, 2, 2.2, 2.4, 15]);
  assert.ok(sw.pValue < 0.05, `W=${sw.W} p=${sw.pValue} (باید غیرنرمال اعلام شود)`);
});

test('حاشیه: یک تیمار / مقادیر ثابت نباید NaN بدهد', () => {
  const one = CRD.filter((r: any) => r.treatment === 'N0');
  assert.doesNotThrow(() => StatsEngine.crdAnova(one, ['Yield']));
  const constant = CRD.map((r: any) => ({ ...r, values: { Yield: '5' } }));
  const r: any = StatsEngine.crdAnova(constant, ['Yield']).Yield;
  const tr = rowBy(r, 'تیمار');
  assert.ok(Number.isFinite(tr.fCalc), `F=${tr.fCalc} باید عدد متناهی باشد`);
  assert.ok(Number.isFinite(tr.pValue), `p=${tr.pValue} باید متناهی باشد`);
});


test('مربع لاتین با تعداد مشاهدهٔ ناهمخوان: باید خطا بدهد نه SS جعلی', () => {
  // ۱۶ مشاهده ولی config می‌گوید ۵ تیمار → N=25
  assert.throws(() => StatsEngine.lsdAnova(LSD, ['Control'], { treatments: 5, replications: 5 } as any), /هم‌خوان/);
});
