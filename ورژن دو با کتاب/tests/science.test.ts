/**
 * tests/science.test.ts — اعتبارسنجی علمی موتور
 * ۱) اتحادهای ریاضی که باید دقیقاً برقرار باشند (q↔t، F↔t، Duncan↔LSD)
 * ۲) شبیه‌سازی مونت‌کارلو برای نرخ خطای نوع اول و نرخ خطای خانواده‌ای (FWER)
 * ۳) آزمون ویژگی: بستار SS روی دادهٔ تصادفی، و ناسازگاری نداشتن حروف گروه‌بندی
 * اجرا: npx tsx --test tests/science.test.ts
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { StatsEngine } from '../src/engine/statsEngine.ts';
import { qCritical, tCritical, fCritical, fPValue, tCDF } from '../src/engine/distributions.ts';

const close = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;

// RNG قابل تکرار
function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function gauss(rnd: () => number) {
  let u = 0, v = 0;
  while (!u) u = rnd();
  while (!v) v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

type Row = { id: string; rep: number; treatment: string; values: Record<string, string>; factorA?: number; factorB?: number; row?: number; col?: number };

function groupedData(means: number[], sd: number, rnd: () => number, reps = 5): Row[] {
  const rows: Row[] = [];
  means.forEach((m, t) => {
    for (let r = 1; r <= reps; r++) {
      rows.push({ id: `${t}_${r}`, rep: r, treatment: `T${t + 1}`, values: { y: (m + sd * gauss(rnd)).toFixed(6) } });
    }
  });
  return rows;
}

// ───────────── ۱) اتحادهای ریاضی ─────────────
test('اتحاد q↔t: q(α, k=2, ν) = √2 · t(1-α/2, ν)', () => {
  for (const v of [5, 10, 12, 20, 30, 60]) {
    const q = qCritical(0.05, 2, v);
    const expected = Math.SQRT2 * tCritical(0.05, v);
    assert.ok(close(q, expected, 0.01), `ν=${v}: q=${q.toFixed(4)} ولی √2·t=${expected.toFixed(4)}`);
  }
});

test('اتحاد F↔t: برای df1=1، p(F) باید برابر p(t دوطرفه) باشد', () => {
  for (const [f, v] of [[4.0, 10], [9.0, 25], [0.5, 8]]) {
    const pF = fPValue(f, 1, v);
    const pt = 2 * (1 - tCDF(Math.sqrt(f), v));
    assert.ok(close(pF, pt, 1e-6), `F=${f},ν=${v}: pF=${pF} pt=${pt}`);
  }
});

test('F بحرانی: p-value در نقطهٔ بحرانی باید برابر α باشد', () => {
  for (const [a, d1, d2] of [[0.05, 3, 12], [0.01, 2, 20], [0.05, 5, 40]]) {
    const crit = fCritical(a, d1, d2);
    assert.ok(close(fPValue(crit, d1, d2), a, 1e-4), `α=${a} (${d1},${d2}): p=${fPValue(crit, d1, d2)}`);
  }
});

test('Duncan در دامنهٔ ۲ باید دقیقاً معادل LSD باشد', () => {
  const mse = 1.7, dfE = 15, r = 4;
  const duncan = (StatsEngine as any)._critDiff(2, mse, dfE, r, 'DUNCAN', 5);
  const lsd = (StatsEngine as any)._critDiff(2, mse, dfE, r, 'LSD', 5);
  assert.ok(close(duncan, lsd, 1e-6), `Duncan=${duncan} LSD=${lsd}`);
});

test('q بحرانی با افزایش k زیاد و با افزایش df کم می‌شود', () => {
  const qs = [2, 3, 4, 5, 8, 12].map(k => qCritical(0.05, k, 20));
  for (let i = 1; i < qs.length; i++) assert.ok(qs[i] > qs[i - 1], `q باید صعودی باشد: ${qs}`);
  const byDf = [5, 10, 20, 60, 120].map(v => qCritical(0.05, 5, v));
  for (let i = 1; i < byDf.length; i++) assert.ok(byDf[i] < byDf[i - 1], `q باید با df نزولی باشد: ${byDf}`);
});

// ───────────── ۲) شبیه‌سازی نرخ خطا ─────────────
test('نرخ خطای نوع اول ANOVA در حالت نرمال ≈ ۵٪ (۶۰۰ شبیه‌سازی)', () => {
  const rnd = rng(11);
  let rej = 0;
  const T = 600;
  for (let t = 0; t < T; t++) {
    const data = groupedData([0, 0, 0, 0], 1, rnd, 5);
    const res = StatsEngine.crdAnova(data, ['y'], { treatments: 4, replications: 5, traits: ['y'] } as any).y;
    const p = res.sources[0].pValue;
    if (p < 0.05) rej++;
  }
  const rate = rej / T;
  assert.ok(rate > 0.025 && rate < 0.08, `نرخ خطای نوع اول ${(rate * 100).toFixed(1)}٪ (انتظار ~۵٪)`);
});

test('Tukey: نرخ خطای خانواده‌ای ≈ ۵٪ با ۴ گروه هم‌میانگین', () => {
  const rnd = rng(23);
  let any = 0;
  const T = 400;
  for (let t = 0; t < T; t++) {
    const data = groupedData([0, 0, 0, 0], 1, rnd, 5);
    const anova = StatsEngine.crdAnova(data, ['y'], { treatments: 4, replications: 5, traits: ['y'] } as any).y;
    const ph = StatsEngine.postHoc(data, 'y', anova, 'TUKEY', { treatments: 4, replications: 5 } as any);
    const letters = ph.groups.map(g => g.letter);
    if (new Set(letters).size > 1) any++;
  }
  const fwer = any / T;
  assert.ok(fwer > 0.025 && fwer < 0.085, `FWER توکی ${(fwer * 100).toFixed(1)}٪ (انتظار ~۵٪)`);
});

test('ترتیب قدرت آزمون‌ها: Tukey < Duncan < LSD (نرخ خطای خانواده‌ای)', () => {
  const rnd = rng(37);
  const T = 300;
  const rates: Record<string, number> = { TUKEY: 0, DUNCAN: 0, LSD: 0 };
  for (let t = 0; t < T; t++) {
    const data = groupedData([0, 0, 0, 0], 1, rnd, 5);
    const anova = StatsEngine.crdAnova(data, ['y'], { treatments: 4, replications: 5, traits: ['y'] } as any).y;
    for (const method of ['TUKEY', 'DUNCAN', 'LSD'] as const) {
      const ph = StatsEngine.postHoc(data, 'y', anova, method, { treatments: 4, replications: 5 } as any);
      if (new Set(ph.groups.map(g => g.letter)).size > 1) rates[method]++;
    }
  }
  const t3 = rates.TUKEY / T, d3 = rates.DUNCAN / T, l3 = rates.LSD / T;
  assert.ok(t3 <= d3 + 0.005, `Tukey (${(t3 * 100).toFixed(1)}٪) نباید از Duncan (${(d3 * 100).toFixed(1)}٪) آزادتر باشد`);
  assert.ok(d3 <= l3 + 0.005, `Duncan (${(d3 * 100).toFixed(1)}٪) نباید از LSD (${(l3 * 100).toFixed(1)}٪) آزادتر باشد`);
});

// ───────────── ۳) آزمون ویژگی روی دادهٔ تصادفی ─────────────
test('بستار SS روی ۱۰ مجموعهٔ تصادفی در هر ۵ طرح', () => {
  const rnd = rng(101);
  const check = (name: string, res: any) => {
    const total = res.sources[res.sources.length - 1].ss;
    const parts = res.sources.slice(0, -1).reduce((s: number, x: any) => s + x.ss, 0);
    assert.ok(Math.abs(total - parts) < Math.max(1e-6, Math.abs(total) * 1e-9) + 2e-3, `${name}: ${parts} ≠ ${total}`);
  };
  for (let it = 0; it < 10; it++) {
    const t = 4, r = 5, a = 2, b = 3;
    const crd = groupedData([1, 2, 3, 4], 0.8, rnd, r);
    check('CRD', StatsEngine.crdAnova(crd, ['y'], { treatments: t, replications: r, traits: ['y'] } as any).y);

    const rcbd: Row[] = [];
    for (let i = 0; i < t; i++) for (let j = 0; j < r; j++)
      rcbd.push({ id: `${i}${j}`, rep: j + 1, treatment: `T${i + 1}`, values: { y: (i + j + 0.5 * gauss(rnd)).toFixed(6) } });
    check('RCBD', StatsEngine.rcbdAnova(rcbd, ['y'], { treatments: t, replications: r, traits: ['y'] } as any).y);

    const lsdRows: Row[] = [];
    for (let i = 0; i < t; i++) for (let j = 0; j < t; j++)
      lsdRows.push({ id: `${i}${j}`, rep: i + 1, treatment: `T${((i + j) % t) + 1}`, row: i + 1, col: j + 1, values: { y: (i + j + 0.5 * gauss(rnd)).toFixed(6) } });
    check('LSD', StatsEngine.lsdAnova(lsdRows, ['y'], { treatments: t, replications: t, traits: ['y'] } as any).y);

    const fac: Row[] = [];
    for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) for (let k = 1; k <= r; k++)
      fac.push({ id: `${i}${j}${k}`, rep: k, treatment: `A${i}B${j}`, factorA: i + 1, factorB: j + 1, values: { y: (i + j + k + 0.5 * gauss(rnd)).toFixed(6) } });
    check('FACT', StatsEngine.factorialAnova(fac, ['y'], { treatments: a * b, replications: r, traits: ['y'], factors: { factorA: a, factorB: b } } as any).y);
    check('SPLIT', StatsEngine.splitPlotAnova(fac, ['y'], { treatments: a * b, replications: r, traits: ['y'], plots: { mainPlots: a, subPlots: b } } as any).y);
  }
});

test('حروف گروه‌بندی: هیچ جفت معنی‌داری حرف مشترک ندارد و هر جفت غیرمعنی‌دار حرف مشترک دارد', () => {
  const rnd = rng(2024);
  const T = 25;
  for (let t = 0; t < T; t++) {
    const k = 3 + Math.floor(rnd() * 4);           // ۳ تا ۶ تیمار
    const r = 4 + Math.floor(rnd() * 3);           // ۴ تا ۶ تکرار
    const means = Array.from({ length: k }, () => 10 + rnd() * 5);
    const data = groupedData(means, 1, rnd, r);
    const anova = StatsEngine.crdAnova(data, ['y'], { treatments: k, replications: r, traits: ['y'] } as any).y;
    const method = (['DUNCAN', 'TUKEY', 'LSD'] as const)[t % 3];
    const ph = StatsEngine.postHoc(data, 'y', anova, method, { treatments: k, replications: r } as any);

    // ماتریس تفاوت معنی‌دار مستقل از حروف
    const { mse, dfE } = ph;
    const meansSorted = [...ph.groups].sort((a, b) => b.mean - a.mean);
    const letters = meansSorted.map(g => g.letter);
    for (let i = 0; i < k; i++) {
      for (let j = i + 1; j < k; j++) {
        const diff = Math.abs(meansSorted[i].mean - meansSorted[j].mean);
        const crit = (StatsEngine as any)._critDiff(j - i + 1, mse, dfE, r, method, k);
        const ns = diff <= crit;
        const share = [...letters[i]].some(l => letters[j].includes(l));
        assert.equal(share, ns, `${method} k=${k}: ${meansSorted[i].name}(${letters[i]}) و ${meansSorted[j].name}(${letters[j]}) ns=${ns} share=${share}`);
      }
    }
  }
});

test('ترتیب حروف از بالاترین میانگین شروع می‌شود', () => {
  const rnd = rng(77);
  for (let t = 0; t < 10; t++) {
    const means = Array.from({ length: 5 }, () => 5 + rnd() * 10);
    const data = groupedData(means, 1.2, rnd, 5);
    const anova = StatsEngine.crdAnova(data, ['y'], { treatments: 5, replications: 5, traits: ['y'] } as any).y;
    const ph = StatsEngine.postHoc(data, 'y', anova, 'TUKEY', { treatments: 5, replications: 5 } as any);
    assert.ok(ph.groups[0].letter.includes('a'), `تیمار برتر باید حرف a داشته باشد، دارد: ${ph.groups[0].letter}`);
  }
});
