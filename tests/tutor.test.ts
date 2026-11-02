/**
 * tests/tutor.test.ts — صحت گزارش آموزشی
 * تضمین می‌کند اعداد متن با خروجی موتور یکی باشند و هشدارها درست فعال شوند.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runLocalAnalysis } from '../src/services/localEngine.ts';
import { buildTutorReport, designGuide } from '../src/engine/tutor.ts';

type Row = any;

function crd(vals: Record<string, number[]>): Row[] {
  const out: Row[] = []; let i = 0;
  for (const [t, arr] of Object.entries(vals)) arr.forEach((v, r) => out.push({ id: String(++i), rep: r + 1, treatment: t, values: { Yield: String(v) } }));
  return out;
}
const CRD = crd({ N0: [2.536, 2.458, 2.741, 2.612], N50: [2.883, 3.025, 2.756, 2.941], N100: [3.585, 3.312, 3.488, 3.741], N150: [4.016, 3.825, 3.912, 4.105] });

const RCBD: Row[] = (() => {
  const v: Record<string, number[]> = { V1: [3.12, 3.05, 3.18, 2.95], V2: [2.98, 3.15, 3.02, 3.08], V3: [3.45, 3.62, 3.51, 3.58], V4: [3.21, 3.08, 3.35, 3.42], V5: [2.87, 2.75, 2.92, 2.81] };
  const out: Row[] = []; let i = 0;
  for (const [t, arr] of Object.entries(v)) arr.forEach((x, r) => out.push({ id: String(++i), rep: r + 1, treatment: t, values: { Yield: String(x) } }));
  return out;
})();

const LSD: Row[] = [
  [1, 1, 'A', 82.5], [1, 2, 'B', 71.3], [1, 3, 'C', 65.8], [1, 4, 'D', 54.2],
  [2, 1, 'B', 73.1], [2, 2, 'C', 68.4], [2, 3, 'D', 55.7], [2, 4, 'A', 84.2],
  [3, 1, 'C', 66.9], [3, 2, 'D', 52.8], [3, 3, 'A', 81.6], [3, 4, 'B', 70.5],
  [4, 1, 'D', 56.3], [4, 2, 'A', 83.8], [4, 3, 'B', 72.4], [4, 4, 'C', 67.1],
].map(([r, c, t, v], i) => ({ id: `l${i}`, rep: r, treatment: t, row: r, col: c, values: { Control: String(v) } }));

const FACT: Row[] = (() => {
  const out: Row[] = []; let i = 0;
  const data = [
    [1, 1, 1, 6.25], [1, 1, 2, 7.42], [1, 1, 3, 8.15], [1, 2, 1, 6.85], [1, 2, 2, 8.35], [1, 2, 3, 9.82],
    [2, 1, 1, 6.01], [2, 1, 2, 7.58], [2, 1, 3, 8.32], [2, 2, 1, 7.02], [2, 2, 2, 8.51], [2, 2, 3, 9.65],
    [3, 1, 1, 6.18], [3, 1, 2, 7.25], [3, 1, 3, 8.05], [3, 2, 1, 6.92], [3, 2, 2, 8.28], [3, 2, 3, 9.91],
  ];
  for (const [r, a, b, v] of data) out.push({ id: String(++i), rep: r, factorA: a, factorB: b, treatment: `A${a}B${b}`, values: { Yield: String(v) } });
  return out;
})();

const SP: Row[] = (() => {
  const out: Row[] = []; let i = 0;
  const data = [
    [1, 1, 1, 2850], [1, 1, 2, 3120], [1, 1, 3, 2980], [1, 2, 1, 3250], [1, 2, 2, 3580], [1, 2, 3, 3420],
    [2, 1, 1, 2780], [2, 1, 2, 3050], [2, 1, 3, 2910], [2, 2, 1, 3180], [2, 2, 2, 3620], [2, 2, 3, 3380],
    [3, 1, 1, 2920], [3, 1, 2, 3180], [3, 1, 3, 3040], [3, 2, 1, 3310], [3, 2, 2, 3650], [3, 2, 3, 3450],
  ];
  for (const [r, a, b, v] of data) out.push({ id: String(++i), rep: r, factorA: a, factorB: b, treatment: `A${a}B${b}`, values: { Yield: String(v) } });
  return out;
})();

const CASES = [
  { name: 'CRD', design: 'CRD', data: CRD, traits: ['Yield'], cfg: { treatments: 4, replications: 4, traits: ['Yield'] } },
  { name: 'RCBD', design: 'RCBD', data: RCBD, traits: ['Yield'], cfg: { treatments: 5, replications: 4, traits: ['Yield'] } },
  { name: 'LSD', design: 'LSD', data: LSD, traits: ['Control'], cfg: { treatments: 4, replications: 4, traits: ['Control'] } },
  { name: 'FACT', design: 'FACTORIAL', data: FACT, traits: ['Yield'], cfg: { treatments: 6, replications: 3, traits: ['Yield'], factors: { factorA: 2, factorB: 3 } } },
  { name: 'SP', design: 'SPLIT_PLOT', data: SP, traits: ['Yield'], cfg: { treatments: 6, replications: 3, traits: ['Yield'], plots: { mainPlots: 2, subPlots: 3 } } },
];

const build = (c: any, method: any) => {
  const result = runLocalAnalysis({ data: c.data, traits: c.traits, designType: c.design, config: c.cfg, method });
  return { result, report: buildTutorReport({ designType: c.design, config: c.cfg, result, method }) };
};

test('برای هر ۵ طرح و هر ۳ روش، گزارش ساخته می‌شود و خالی نیست', () => {
  for (const c of CASES) {
    for (const m of ['DUNCAN', 'TUKEY', 'LSD'] as const) {
      const { report } = build(c, m);
      assert.ok(report.sections.length >= 3, `${c.name}/${m}: فقط ${report.sections.length} بخش`);
      assert.ok(report.plainText.length > 500, `${c.name}/${m}: متن کوتاه`);
      assert.ok(report.plainText.includes(c.design === 'SPLIT_PLOT' ? 'کرت‌های خردشده' : ''), `${c.name}: عنوان طرح نیامده`);
    }
  }
});

test('متن گزارش هیچ NaN / undefined / mojibake ندارد', () => {
  for (const c of CASES) {
    const { report } = build(c, 'TUKEY');
    const text = report.plainText;
    assert.ok(!/NaN|undefined|Infinity|null/.test(text), `${c.name}: مقدار نامعتبر در متن`);
    assert.ok(!/[ØÙ][\u0080-\u00BF]/.test(text), `${c.name}: کاراکتر خراب (mojibake)`);
    assert.ok(/[آ-ی]/.test(text), `${c.name}: متن فارسی نیست`);
  }
});

test('جای‌گذاری فرمول F عددی درست است (F = MS_t ÷ MS_e)', () => {
  for (const c of CASES) {
    const { report } = build(c, 'TUKEY');
    const formula = report.sections.flatMap(s => s.blocks).find(b => b.kind === 'formula');
    assert.ok(formula, `${c.name}: بلوک فرمول نیست`);
    const nums = (formula!.text.match(/[\d.]+/g) || []).map(Number).filter(n => n > 0);
    assert.ok(nums.length >= 3, `${c.name}: اعداد فرمول ${formula!.text}`);
    const [msT, msE, f] = nums;
    assert.ok(Math.abs(msT / msE - f) < 0.02, `${c.name}: ${msT}/${msE} = ${(msT / msE).toFixed(3)} ولی متن ${f} گفته`);
  }
});

test('MSE و درجات آزادی متن با خروجی موتور می‌خواند', () => {
  for (const c of CASES) {
    const { result, report } = build(c, 'DUNCAN');
    const anova: any = result.anovaResults[c.traits[0]];
    const errRows = anova.sources.filter((s: any) => s.source.includes('خطا'));
    const err = errRows[errRows.length - 1];
    const text = report.plainText;
    assert.ok(text.includes(err.ms.toFixed(4)), `${c.name}: MSE=${err.ms.toFixed(4)} در متن نیست`);
    assert.ok(text.includes(String(err.df)), `${c.name}: df=${err.df} در متن نیست`);
  }
});

test('هشدار CV بالا فعال می‌شود', () => {
  const noisy = crd({ A: [0.2, 9.1, 1.3, 8.4], B: [0.4, 8.8, 1.1, 9.2], C: [0.3, 9.5, 1.4, 8.9], D: [0.5, 9.0, 1.2, 8.6] });
  const cfg = { treatments: 4, replications: 4, traits: ['Yield'] };
  const result = runLocalAnalysis({ data: noisy, traits: ['Yield'], designType: 'CRD', config: cfg, method: 'TUKEY' });
  const report = buildTutorReport({ designType: 'CRD', config: cfg, result, method: 'TUKEY' });
  const warnings = report.sections.flatMap(s => s.blocks).filter(b => b.kind === 'warning').map(b => b.text).join(' ');
  assert.match(warnings, /ضریب تغییرات/, 'هشدار CV باید بیاید');
});

test('هشدار عدم نرمالی با دادهٔ دارای داده پرت فعال می‌شود', () => {
  const outlier = crd({ A: [10, 10.1, 9.9, 40], B: [10.2, 9.8, 10.1, 9.9], C: [10.1, 10.0, 9.9, 10.2], D: [9.9, 10.1, 10.0, 9.8] });
  const cfg = { treatments: 4, replications: 4, traits: ['Yield'] };
  const result = runLocalAnalysis({ data: outlier, traits: ['Yield'], designType: 'CRD', config: cfg, method: 'LSD' });
  const report = buildTutorReport({ designType: 'CRD', config: cfg, result, method: 'LSD' });
  const all = report.sections.flatMap(s => s.blocks).map(b => b.text).join(' ');
  assert.match(all, /Shapiro/, 'باید به آزمون نرمالی اشاره کند');
});

test('وقتی اثر معنی‌دار نیست، گزارش صریحاً می‌گوید مقایسه انجام نشد', () => {
  const flat = crd({ A: [5.0, 5.2, 4.9, 5.1], B: [5.1, 4.9, 5.0, 5.2], C: [4.9, 5.1, 5.2, 4.8], D: [5.0, 5.0, 5.1, 4.9] });
  const cfg = { treatments: 4, replications: 4, traits: ['Yield'] };
  const result = runLocalAnalysis({ data: flat, traits: ['Yield'], designType: 'CRD', config: cfg, method: 'TUKEY' });
  const report = buildTutorReport({ designType: 'CRD', config: cfg, result, method: 'TUKEY' });
  const text = report.plainText;
  assert.match(text, /معنی‌دار نیست|انجام نمی‌شود/, 'باید نبود معنی‌داری را صریح بگوید');
});

test('خروجی معین است (اجرای دوباره = متن یکسان)', () => {
  const a = build(CASES[0], 'DUNCAN').report.plainText;
  const b = build(CASES[0], 'DUNCAN').report.plainText;
  assert.equal(a, b);
});

test('راهنمای انتخاب طرح برای هر ۵ طرح محتوا دارد', () => {
  const guide = designGuide();
  assert.equal(guide.length, 5);
  for (const g of guide) {
    assert.ok(g.when.length > 60, `${g.id}: توضیح کوتاه`);
    assert.ok(g.model.includes('='), `${g.id}: مدل ندارد`);
  }
});

test('با دو صفت، بخش همبستگی و رگرسیون هم ساخته می‌شود', () => {
  const rows = CRD.map((r: any, i: number) => ({
    ...r,
    values: { ...r.values, Height: (Number(r.values.Yield) * 20 + (i % 3)).toFixed(4) },
  }));
  const cfg = { treatments: 4, replications: 4, traits: ['Yield', 'Height'] };
  const result = runLocalAnalysis({ data: rows, traits: cfg.traits, designType: 'CRD', config: cfg, method: 'DUNCAN' });
  const report = buildTutorReport({ designType: 'CRD', config: cfg, result, method: 'DUNCAN' });
  const text = report.plainText;
  assert.match(text, /همبستگی/, 'بخش همبستگی نیامده');
  assert.match(text, /R²|R2/, 'رگرسیون نیامده');
  assert.ok(result.correlationMatrix, 'ماتریس همبستگی ساخته نشده');
});
