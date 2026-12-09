/**
 * statsEngine.ts
 * موتور محاسبات آماری پیشرفته و دقیق منطبق بر کتاب مرجع:
 * «طرح‌های آزمایشی در علوم کشاورزی» تألیف دکتر سیدعلی پیغمبری، استاد دانشگاه تهران
 * 
 * شامل:
 * ۱) تجزیه واریانس ANOVA برای ۵ طرح کشاورزی:
 *    - طرح کاملاً تصادفی (CRD) متعادل و نامتعادل (بخش ۳ ص ۲۷ و ص ۴۲)
 *    - طرح بلوک‌های کامل تصادفی (RCBD) با برآورد داده گمشده یتس و سودمندی نسبی RE% (بخش ۴ ص ۸۷، ۹۳ و ۹۷)
 *    - طرح مربع لاتین (LSD) با برآورد مشاهده از دست رفته و RE% (بخش ۵ ص ۱۲۵، ۱۳۲ و ۱۳۳)
 *    - آزمایش‌های فاکتوریل (Factorial a×b) و تفکیک اثرات (بخش ۸ ص ۱۹۹ و ۲۲۶)
 *    - طرح کرت‌های خردشده (Split-Plot) با دو خطای آزمایشی و ضرایب CVa و CVb (بخش ۱۱ ص ۳۱۳)
 * ۲) محاسبه ضریب تصحیح (CF)، مجموع کل (G)، میانگین کل و ضرایب تغییرات (CV%)
 * ۳) ثبت مراحل دقیق فرمول‌های عددی جای‌گذاری‌شده (NumericalFormulaStep) جهت ارائه کلاسی و دفاع
 * ۴) مقایسه میانگین با آزمون‌های Duncan، Tukey HSD، LSD، Dunnett و SNK با حروف گروه‌بندی
 * ۵) تولید کدهای نرم‌افزارهای SAS، R (agricolae)، SPSS و MSTAT-C و شبیه‌سازی خروجی سیستم SAS
 * ۶) مقایسه‌های گروهی ارتوگونال (Orthogonal Contrasts) بر اساس بخش هفتم کتاب (ص ۱۷۱)
 * ۷) تبدیل داده‌ها: رادیکالی، لگاریتمی، زاویه‌ای (آرک‌سینوس) و معکوس (بخش ششم کتاب ص ۱۶۵)
 * ۸) آزمون نرمالیته Shapiro-Wilk، ماتریس همبستگی پیرسون و رگرسیون خطی
 */

import { fCritical, fPValue, qCritical, dunnettCritical, normalQuantile, tCritical, normalCDF } from './distributions.js';
import { DesignType } from '../types/index.js';
import type {
  DataRow, ExperimentalConfig,
  TraitStats, AnovaResult, AnovaSource,
  PostHocResult, MeanGroup, ComparisonMethod,
  CorrelationMatrix, RegressionResult, PolynomialResponseResult,
  MissingPlotEstimation, OrthogonalContrast, InteractionSlice,
  NumericalFormulaStep, SoftwareCodePack, SplitPlotSE,
} from '../types/index.js';

function getValues(data: DataRow[], trait: string): number[] {
  return data.map(r => parseFloat(r.values[trait])).filter(v => !isNaN(v));
}

function mean(arr: number[]): number {
  return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
}

function sum(arr: number[]): number {
  return arr.reduce((a, b) => a + b, 0);
}

function getSig(f: number, df1: number, df2: number): 'ns' | '*' | '**' {
  if (df1 <= 0 || df2 <= 0 || !Number.isFinite(f)) return 'ns';
  const f05 = fCritical(0.05, df1, df2);
  const f01 = fCritical(0.01, df1, df2);
  if (f > f01) return '**';
  if (f > f05) return '*';
  return 'ns';
}

function assertValid(data: DataRow[], designType: DesignType, cfg?: ExperimentalConfig): void {
  if (!cfg) return;
  const msgs = StatsEngine.validate(data, designType, cfg);
  if (msgs.length) throw new Error(msgs.join(' '));
}

function makeSource(
  source: string, df: number, ss: number, ms: number,
  f: number, df1: number, df2: number, ems?: string
): AnovaSource {
  return {
    source, df,
    ss: Math.round(ss * 1e6) / 1e6,
    ms: Math.round(ms * 1e6) / 1e6,
    fCalc: Math.round(f * 1e6) / 1e6,
    fTab05: df1 > 0 && df2 > 0 ? fCritical(0.05, df1, df2) : 0,
    fTab01: df1 > 0 && df2 > 0 ? fCritical(0.01, df1, df2) : 0,
    significance: getSig(f, df1, df2),
    pValue: df1 > 0 && df2 > 0 ? fPValue(f, df1, df2) : 1,
    ems,
  };
}

function errorRow(df: number, ss: number, ms: number, label = 'خطای آزمایشی (Error)', ems = 'σ_e²'): AnovaSource {
  return {
    source: label, df,
    ss: Math.round(ss * 1e6) / 1e6,
    ms: Math.round(ms * 1e6) / 1e6,
    fCalc: 0, fTab05: 0, fTab01: 0,
    significance: 'ns', pValue: 1,
    ems,
  };
}

function totalRow(df: number, ss: number): AnovaSource {
  return {
    source: 'کل (Total)', df,
    ss: Math.round(ss * 1e6) / 1e6,
    ms: 0, fCalc: 0, fTab05: 0, fTab01: 0,
    significance: 'ns', pValue: 1,
  };
}

export class StatsEngine {

  /** آمار توصیفی جامع برای هر صفت */
  static calculateStats(data: DataRow[], traits: string[]): Record<string, TraitStats> {
    const out: Record<string, TraitStats> = {};
    traits.forEach(trait => {
      const vals = getValues(data, trait);
      if (vals.length < 3) return;
      const n = vals.length;
      const mu = mean(vals);
      const variance = vals.reduce((s, v) => s + (v - mu) ** 2, 0) / (n - 1);
      const sd = Math.sqrt(variance);
      const cv = mu !== 0 ? (sd / Math.abs(mu)) * 100 : 0;
      const m2 = vals.reduce((s, v) => s + (v - mu) ** 2, 0) / n;
      const skew = n >= 3 && m2 > 0
        ? (vals.reduce((s, v) => s + (v - mu) ** 3, 0) / n) / Math.pow(m2, 1.5)
        : 0;
      const kurt = n >= 4 && m2 > 0
        ? (vals.reduce((s, v) => s + (v - mu) ** 4, 0) / n) / (m2 * m2) - 3
        : 0;
      const sw = StatsEngine.shapiroWilk(vals);
      out[trait] = {
        traitName: trait,
        n, mean: mu, variance, stdDev: sd, cv,
        skewness: skew, kurtosis: kurt,
        min: Math.min(...vals), max: Math.max(...vals),
        swW: sw.W, swPValue: sw.pValue,
        isNormal: sw.pValue > 0.05,
      };
    });
    return out;
  }

  /** آزمون نرمالیته Shapiro-Wilk — الگوریتم Royston (1995) */
  static shapiroWilk(x: number[]): { W: number; pValue: number } {
    const n = x.length;
    if (n < 3) return { W: 1, pValue: 1 };
    const sorted = [...x].sort((a, b) => a - b);
    const mu = mean(sorted);
    const SS = sorted.reduce((s, v) => s + (v - mu) ** 2, 0);
    if (SS <= 1e-300) return { W: 1, pValue: 1 };

    const m = new Array(n + 1).fill(0);
    for (let i = 1; i <= n; i++) m[i] = normalQuantile((i - 0.375) / (n + 0.25));
    const mm = m.reduce((acc, v) => acc + v * v, 0);
    const c = m.map(v => v / Math.sqrt(mm));
    const a = new Array(n + 1).fill(0);

    if (n === 3) {
      a[1] = -Math.SQRT1_2; a[3] = Math.SQRT1_2;
    } else if (n === 4) {
      a[1] = -0.6872; a[2] = -0.1677; a[3] = 0.1677; a[4] = 0.6872;
    } else if (n === 5) {
      a[1] = -0.6646; a[2] = -0.2415; a[3] = 0; a[4] = 0.2415; a[5] = 0.6646;
    } else {
      const u = 1 / Math.sqrt(n);
      a[n] = c[n] + 0.221157 * u - 0.147981 * u ** 2 - 2.071190 * u ** 3 + 4.434685 * u ** 4 - 2.706056 * u ** 5;
      a[n - 1] = c[n - 1] + 0.042981 * u - 0.293762 * u ** 2 - 1.752461 * u ** 3 + 5.682633 * u ** 4 - 3.582633 * u ** 5;
      const phi = (mm - 2 * m[n] ** 2 - 2 * m[n - 1] ** 2) / (1 - 2 * a[n] ** 2 - 2 * a[n - 1] ** 2);
      const sp = Math.sqrt(Math.max(phi, 1e-12));
      for (let i = 1; i <= n; i++) a[i] = m[i] / sp;
      a[n] = c[n] + 0.221157 * u - 0.147981 * u ** 2 - 2.071190 * u ** 3 + 4.434685 * u ** 4 - 2.706056 * u ** 5;
      a[n - 1] = c[n - 1] + 0.042981 * u - 0.293762 * u ** 2 - 1.752461 * u ** 3 + 5.682633 * u ** 4 - 3.582633 * u ** 5;
      a[1] = -a[n]; a[2] = -a[n - 1];
    }

    let b = 0;
    for (let i = 1; i <= n; i++) b += a[i] * sorted[i - 1];
    const W = Math.min(1, Math.max(0, (b * b) / SS));

    let z: number;
    if (n <= 11) {
      const gamma = -2.273 + 0.459 * n;
      const muG = 0.544 - 0.39978 * n + 0.025054 * n ** 2 - 0.0006714 * n ** 3;
      const sigmaG = Math.exp(1.3822 - 0.77857 * n + 0.062767 * n ** 2 - 0.0020322 * n ** 3);
      const y = -Math.log(gamma - Math.log(1 - W + 1e-12));
      z = (y - muG) / sigmaG;
    } else {
      const u = Math.log(n);
      const mu = -1.5861 - 0.31082 * u - 0.083751 * u ** 2 + 0.0038915 * u ** 3;
      const sigma = Math.exp(-0.4803 - 0.082676 * u + 0.0030302 * u ** 2);
      const y = Math.log(1 - W + 1e-12);
      z = (y - mu) / sigma;
    }
    const pValue = Math.min(1, Math.max(0, 1 - normalCDF(z)));
    return { W: Math.round(W * 1e4) / 1e4, pValue: Math.round(pValue * 1e4) / 1e4 };
  }

  // ==========================================================
  // ۱) ANOVA — طرح کاملاً تصادفی (CRD)
  // منطبق بر بخش سوم کتاب دکتر پیغمبری (ص ۲۷-۴۶)
  // پشتیبانی از هر دو حالت: متعادل (Balanced) و نامتعادل (Unbalanced)
  // ==========================================================
  static crdAnova(data: DataRow[], traits: string[], cfg?: ExperimentalConfig): Record<string, AnovaResult> {
    assertValid(data, DesignType.CRD, cfg);
    const out: Record<string, AnovaResult> = {};

    traits.forEach(trait => {
      const groups: Record<string, number[]> = {};
      data.forEach(d => {
        const v = parseFloat(d.values[trait]);
        if (!isNaN(v)) {
          if (!groups[d.treatment]) groups[d.treatment] = [];
          groups[d.treatment].push(v);
        }
      });

      const tNames = Object.keys(groups);
      const t = tNames.length;
      const allVals = Object.values(groups).flat();
      const N = allVals.length;
      if (t < 2 || N < 3) return;

      const G = sum(allVals);
      const CF = (G * G) / N;
      const SST = allVals.reduce((s, v) => s + v * v, 0) - CF;

      // محاسبه SS تیمار (فرمول عمومی برای مساوی و نامساوی ص ۴۲ کتاب)
      const SStr = Object.values(groups).reduce((s, arr) => s + sum(arr) ** 2 / arr.length, 0) - CF;
      const SSE = Math.max(0, SST - SStr);

      const dfTr = t - 1;
      const dfE = N - t;
      const dfTot = N - 1;

      const msTr = SStr / dfTr;
      const msE = dfE > 0 ? SSE / dfE : 0;
      const fTr = msE > 0 ? msTr / msE : 0;

      const grandMean = G / N;
      const cv = grandMean !== 0 ? (Math.sqrt(Math.max(0, msE)) / Math.abs(grandMean)) * 100 : 0;

      const repCounts = tNames.map(k => groups[k].length);
      const isBalanced = repCounts.every(rCount => rCount === repCounts[0]);

      const formulaSteps: NumericalFormulaStep[] = [
        {
          label: 'ضریب تصحیح (Correction Factor)',
          symbol: 'CF',
          formulaTex: 'CF = \\frac{G^2}{N}',
          calculationStr: `CF = (${G.toFixed(2)})² ÷ ${N} = ${(G*G).toFixed(2)} ÷ ${N}`,
          resultValue: Math.round(CF * 1e4) / 1e4,
          bookNote: 'کتاب دکتر پیغمبری، بخش ۳-۶، ص ۳۰',
          bookPage: 30,
        },
        {
          label: 'مجموع مربعات کل (SS Total)',
          symbol: 'SS_{Total}',
          formulaTex: 'SS_{Tot} = \\sum \\sum y_{ij}^2 - CF',
          calculationStr: `${(SST + CF).toFixed(2)} - ${CF.toFixed(2)}`,
          resultValue: Math.round(SST * 1e4) / 1e4,
        },
        {
          label: isBalanced ? 'مجموع مربعات تیمار (متعادل)' : 'مجموع مربعات تیمار (تکرار نامساوی)',
          symbol: 'SS_{Treatment}',
          formulaTex: isBalanced ? 'SS_{trt} = \\frac{\\sum T_i^2}{r} - CF' : 'SS_{trt} = \\sum \\frac{T_i^2}{r_i} - CF',
          calculationStr: `${(SStr + CF).toFixed(2)} - ${CF.toFixed(2)}`,
          resultValue: Math.round(SStr * 1e4) / 1e4,
          bookNote: isBalanced ? 'بخش ۳-۶، ص ۳۱' : 'بخش ۳-۸، ص ۴۲ (طرح نامتعادل)',
          bookPage: isBalanced ? 31 : 42,
        },
        {
          label: 'مجموع مربعات خطای آزمایشی',
          symbol: 'SS_{Error}',
          formulaTex: 'SS_E = SS_{Tot} - SS_{trt}',
          calculationStr: `${SST.toFixed(2)} - ${SStr.toFixed(2)}`,
          resultValue: Math.round(SSE * 1e4) / 1e4,
        },
        {
          label: 'آماره F تیمارها',
          symbol: 'F_{trt}',
          formulaTex: 'F = \\frac{MS_{trt}}{MS_E}',
          calculationStr: `${msTr.toFixed(3)} ÷ ${msE.toFixed(3)}`,
          resultValue: Math.round(fTr * 1e4) / 1e4,
        },
        {
          label: 'ضریب تغییرات آزمایشی',
          symbol: 'CV%',
          formulaTex: 'CV = \\frac{\\sqrt{MS_E}}{\\bar{y}} \\times 100',
          calculationStr: `(√${msE.toFixed(3)} ÷ ${grandMean.toFixed(2)}) × 100`,
          resultValue: `${cv.toFixed(2)}%`,
        },
      ];

      out[trait] = {
        traitName: trait,
        cf: Math.round(CF * 1e4) / 1e4,
        grandTotal: Math.round(G * 1e4) / 1e4,
        grandMean: Math.round(grandMean * 1e4) / 1e4,
        cv: Math.round(cv * 100) / 100,
        bookCitation: isBalanced ? 'کتاب دکتر پیغمبری، بخش سوم، ص ۳۲ (مثال ۱-۳)' : 'کتاب دکتر پیغمبری، بخش سوم، ص ۴۲ (طرح نامتعادل)',
        bookPage: isBalanced ? 32 : 42,
        formulaSteps,
        sources: [
          makeSource('تیمار (Treatment)', dfTr, SStr, msTr, fTr, dfTr, dfE, 'σ_e² + r·σ_t²'),
          errorRow(dfE, SSE, msE, 'خطای آزمایشی (Error)', 'σ_e²'),
          totalRow(dfTot, SST),
        ],
      };
    });

    return out;
  }

  // ==========================================================
  // ۲) ANOVA — طرح بلوک‌های کامل تصادفی (RCBD)
  // منطبق بر بخش چهارم کتاب دکتر پیغمبری (ص ۸۷-۱۱۵)
  // شامل برآورد داده گمشده یتس (ص ۹۳) و سودمندی نسبی RE (ص ۹۷)
  // ==========================================================
  static rcbdAnova(data: DataRow[], traits: string[], cfg: ExperimentalConfig): Record<string, AnovaResult> {
    assertValid(data, DesignType.RCBD, cfg);
    const out: Record<string, AnovaResult> = {};
    const t = cfg.treatments, r = cfg.replications, N = t * r;

    traits.forEach(trait => {
      const rowsWithVal = data.map(d => ({
        id: d.id,
        t: d.treatment,
        r: d.rep,
        v: parseFloat(d.values[trait]),
      }));

      const missingRows = rowsWithVal.filter(d => isNaN(d.v));
      let missingInfo: MissingPlotEstimation | undefined;
      let effectiveDfDeduction = 0;

      // برآورد تک مشاهده گمشده با فرمول یتس (کتاب پیغمبری ص ۹۳-۹۴)
      if (missingRows.length === 1 && t > 1 && r > 1) {
        const miss = missingRows[0];
        const valid = rowsWithVal.filter(d => !isNaN(d.v));
        const G_prime = sum(valid.map(d => d.v));
        const B = sum(valid.filter(d => d.r === miss.r).map(d => d.v));
        const T = sum(valid.filter(d => d.t === miss.t).map(d => d.v));

        // فرمول یتس: Y = (r*B + t*T - G') / ((r-1)*(t-1))
        const estimated = (r * B + t * T - G_prime) / ((r - 1) * (t - 1));
        miss.v = estimated;
        effectiveDfDeduction = 1;
        missingInfo = {
          rowId: miss.id,
          treatment: miss.t,
          rep: miss.r,
          estimatedValue: Math.round(estimated * 1e4) / 1e4,
          formula: 'Y = (r·B + t·T - G\') / [(r-1)(t-1)]',
          note: `برآورد داده گمشده با فرمول یتس: مقدار برآوردی = ${estimated.toFixed(2)} (۱ درجه آزادی از خطا و کل کسر شد).`,
          bookNote: 'کتاب دکتر پیغمبری، بخش ۴-۵، ص ۹۳',
          bookPage: 93,
        };
      }

      const vals = rowsWithVal.filter(d => !isNaN(d.v));
      if (vals.length < 4) return;

      const G = sum(vals.map(d => d.v));
      const CF = (G * G) / N;
      const SST = vals.reduce((s, d) => s + d.v * d.v, 0) - CF;

      const treatTotals: Record<string, number[]> = {};
      vals.forEach(d => {
        if (!treatTotals[d.t]) treatTotals[d.t] = [];
        treatTotals[d.t].push(d.v);
      });
      const SStr = Object.values(treatTotals).reduce((s, arr) => s + sum(arr) ** 2 / r, 0) - CF;

      const blockTotals: Record<number, number[]> = {};
      vals.forEach(d => {
        if (!blockTotals[d.r]) blockTotals[d.r] = [];
        blockTotals[d.r].push(d.v);
      });
      const SSB = Object.values(blockTotals).reduce((s, arr) => s + sum(arr) ** 2 / t, 0) - CF;

      const SSE = Math.max(0, SST - SStr - SSB);

      const dfTr = t - 1;
      const dfB = r - 1;
      const dfE = Math.max(1, (t - 1) * (r - 1) - effectiveDfDeduction);
      const dfTot = N - 1 - effectiveDfDeduction;

      const msTr = SStr / dfTr;
      const msB = SSB / dfB;
      const msE = dfE > 0 ? SSE / dfE : 0;
      const fTr = msE > 0 ? msTr / msE : 0;
      const fB = msE > 0 ? msB / msE : 0;

      const grandMean = G / vals.length;
      const cv = grandMean !== 0 ? (Math.sqrt(Math.max(0, msE)) / Math.abs(grandMean)) * 100 : 0;

      // سودمندی و کارآیی نسبی RE% نسبت به CRD (کتاب پیغمبری، بخش ۴-۶، ص ۹۷-۹۸):
      let relativeEfficiency: number | undefined;
      if (msE > 0 && dfE > 0) {
        const dfCRD = dfB + dfE;
        const reRaw = (dfB * msB + (dfTr + dfE) * msE) / ((dfB + dfTr + dfE) * msE);
        const dfAdj = ((dfE + 1) * (dfCRD + 3)) / ((dfE + 3) * (dfCRD + 1));
        relativeEfficiency = Math.round(reRaw * dfAdj * 10000) / 100;
      }

      const formulaSteps: NumericalFormulaStep[] = [
        {
          label: 'ضریب تصحیح (Correction Factor)',
          symbol: 'CF',
          formulaTex: 'CF = \\frac{G^2}{t \\times r}',
          calculationStr: `CF = (${G.toFixed(2)})² ÷ ${N} = ${(G*G).toFixed(2)} ÷ ${N}`,
          resultValue: Math.round(CF * 1e4) / 1e4,
          note: undefined,
          bookNote: 'کتاب دکتر پیغمبری، بخش ۴-۴، ص ۹۰',
          bookPage: 90,
        },
        {
          label: 'مجموع مربعات کل (SS Total)',
          symbol: 'SS_{Total}',
          formulaTex: 'SS_{Tot} = \\sum \\sum y_{ij}^2 - CF',
          calculationStr: `${(SST + CF).toFixed(2)} - ${CF.toFixed(2)}`,
          resultValue: Math.round(SST * 1e4) / 1e4,
        },
        {
          label: 'مجموع مربعات تیمارها (SS Treatment)',
          symbol: 'SS_{Treatment}',
          formulaTex: 'SS_{trt} = \\frac{\\sum T_i^2}{r} - CF',
          calculationStr: `${(SStr + CF).toFixed(2)} - ${CF.toFixed(2)}`,
          resultValue: Math.round(SStr * 1e4) / 1e4,
        },
        {
          label: 'مجموع مربعات بلوک‌ها (SS Block)',
          symbol: 'SS_{Block}',
          formulaTex: 'SS_B = \\frac{\\sum B_j^2}{t} - CF',
          calculationStr: `${(SSB + CF).toFixed(2)} - ${CF.toFixed(2)}`,
          resultValue: Math.round(SSB * 1e4) / 1e4,
        },
        {
          label: 'مجموع مربعات خطای آزمایشی (SS Error)',
          symbol: 'SS_{Error}',
          formulaTex: 'SS_E = SS_{Tot} - SS_{trt} - SS_B',
          calculationStr: `${SST.toFixed(2)} - ${SStr.toFixed(2)} - ${SSB.toFixed(2)}`,
          resultValue: Math.round(SSE * 1e4) / 1e4,
        },
        {
          label: 'آماره F تیمارها',
          symbol: 'F_{trt}',
          formulaTex: 'F = \\frac{MS_{trt}}{MS_E}',
          calculationStr: `${msTr.toFixed(3)} ÷ ${msE.toFixed(3)}`,
          resultValue: Math.round(fTr * 1e4) / 1e4,
        },
        {
          label: 'ضریب تغییرات آزمایشی (CV%)',
          symbol: 'CV%',
          formulaTex: 'CV = \\frac{\\sqrt{MS_E}}{\\bar{y}} \\times 100',
          calculationStr: `(√${msE.toFixed(3)} ÷ ${grandMean.toFixed(2)}) × 100`,
          resultValue: `${cv.toFixed(2)}%`,
        },
      ];

      if (relativeEfficiency) {
        formulaSteps.push({
          label: 'سودمندی و کارآیی نسبی (Relative Efficiency)',
          symbol: 'RE%',
          formulaTex: 'RE = \\frac{df_B MS_B + (df_t + df_E) MS_E}{(df_B + df_t + df_E) MS_E} \\times \\frac{(df_E+1)(df_{crd}+3)}{(df_E+3)(df_{crd}+1)} \\times 100',
          calculationStr: `RE = ${relativeEfficiency.toFixed(1)}%`,
          resultValue: `${relativeEfficiency.toFixed(1)}%`,
          note: 'سودمندی نسبی طرح بلوک کامل تصادفی نسبت به طرح کاملاً تصادفی',
          bookNote: 'بخش ۴-۶، ص ۹۷ کتاب دکتر پیغمبری',
          bookPage: 97,
        });
      }

      out[trait] = {
        traitName: trait,
        cf: Math.round(CF * 1e4) / 1e4,
        grandTotal: Math.round(G * 1e4) / 1e4,
        grandMean: Math.round(grandMean * 1e4) / 1e4,
        cv: Math.round(cv * 100) / 100,
        relativeEfficiency,
        missingPlot: missingInfo,
        bookCitation: 'کتاب دکتر پیغمبری، بخش چهارم، ص ۹۱ (جدول ۳-۴)',
        bookPage: 91,
        formulaSteps,
        sources: [
          makeSource('تیمار (Treatment)', dfTr, SStr, msTr, fTr, dfTr, dfE, 'σ_e² + r·σ_t²'),
          makeSource('بلوک (Block)', dfB, SSB, msB, fB, dfB, dfE, 'σ_e² + t·σ_b²'),
          errorRow(dfE, SSE, msE, 'خطای آزمایشی (Error)', 'σ_e²'),
          totalRow(dfTot, SST),
        ],
      };
    });

    return out;
  }

  // ==========================================================
  // ۳) ANOVA — طرح مربع لاتین (LSD)
  // منطبق بر بخش پنجم کتاب دکتر پیغمبری (ص ۱۲۵-۱۵۵)
  // ==========================================================
  static lsdAnova(data: DataRow[], traits: string[], cfg: ExperimentalConfig): Record<string, AnovaResult> {
    assertValid(data, DesignType.LSD, cfg);
    const out: Record<string, AnovaResult> = {};
    const t = cfg.treatments, N = t * t;

    traits.forEach(trait => {
      const rowsWithVal = data.map(d => ({
        id: d.id,
        v: parseFloat(d.values[trait]),
        tr: d.treatment,
        row: d.row ?? 0,
        col: d.col ?? 0,
      }));
      const missingRows = rowsWithVal.filter(d => isNaN(d.v));
      let missingInfo: MissingPlotEstimation | undefined;
      let effectiveDfDeduction = 0;

      // برآورد تک مشاهده گمشده در مربع لاتین با فرمول یتس (بخش ۵-۶، ص ۱۳۲)
      if (missingRows.length === 1 && t >= 3) {
        const miss = missingRows[0];
        const valid = rowsWithVal.filter(d => !isNaN(d.v));
        const G_prime = sum(valid.map(d => d.v));
        const R = sum(valid.filter(d => d.row === miss.row).map(d => d.v));
        const C = sum(valid.filter(d => d.col === miss.col).map(d => d.v));
        const T = sum(valid.filter(d => d.tr === miss.tr).map(d => d.v));
        const estimated = (t * (R + C + T) - 2 * G_prime) / ((t - 1) * (t - 2));
        miss.v = estimated;
        effectiveDfDeduction = 1;
        missingInfo = {
          rowId: miss.id,
          treatment: miss.tr,
          row: miss.row,
          col: miss.col,
          estimatedValue: Math.round(estimated * 1e4) / 1e4,
          formula: 'Y = [r(R + C + T) - 2G\'] / [(r-1)(r-2)]',
          note: `برآورد مشاهده گمشده در ردیف ${miss.row} و ستون ${miss.col}: مقدار برآوردی = ${estimated.toFixed(2)} (۱ درجه آزادی از خطا و کل کسر شد).`,
          bookNote: 'کتاب دکتر پیغمبری، بخش ۵-۶، ص ۱۳۲',
          bookPage: 132,
        };
      }

      const vals = rowsWithVal.filter(d => !isNaN(d.v));
      if (vals.length < 4) return;
      const G = sum(vals.map(d => d.v));
      const CF = (G * G) / N;
      const SST = vals.reduce((s, d) => s + d.v * d.v, 0) - CF;
      const tTotals: Record<string, number[]> = {};
      vals.forEach(d => { if (!tTotals[d.tr]) tTotals[d.tr] = []; tTotals[d.tr].push(d.v); });
      const SStr = Object.values(tTotals).reduce((s, arr) => s + sum(arr) ** 2 / t, 0) - CF;
      const rTotals: Record<number, number[]> = {};
      vals.forEach(d => { if (!rTotals[d.row]) rTotals[d.row] = []; rTotals[d.row].push(d.v); });
      const SSR = Object.values(rTotals).reduce((s, arr) => s + sum(arr) ** 2 / t, 0) - CF;
      const cTotals: Record<number, number[]> = {};
      vals.forEach(d => { if (!cTotals[d.col]) cTotals[d.col] = []; cTotals[d.col].push(d.v); });
      const SSC = Object.values(cTotals).reduce((s, arr) => s + sum(arr) ** 2 / t, 0) - CF;
      const SSE = Math.max(0, SST - SStr - SSR - SSC);
      const dfTr = t - 1, dfR = t - 1, dfC = t - 1;
      const dfE = Math.max(1, (t - 1) * (t - 2) - effectiveDfDeduction);
      const dfTot = N - 1 - effectiveDfDeduction;
      const msTr = SStr / dfTr, msR = SSR / dfR, msC = SSC / dfC;
      const msE = dfE > 0 ? Math.max(0, SSE) / dfE : 0;
      const fTr = msE > 0 ? msTr / msE : 0;
      const fR = msE > 0 ? msR / msE : 0;
      const fC = msE > 0 ? msC / msE : 0;
      const grandMean = G / N;
      const cv = grandMean !== 0 ? (Math.sqrt(Math.max(0, msE)) / Math.abs(grandMean)) * 100 : 0;

      // سودمندی نسبی RE نسبت به RCBD ردیفی (حذف ستون)، RCBD ستونی (حذف ردیف) و CRD (بخش ۵-۷ و ۵-۸، ص ۱۳۳-۱۳۶)
      let relativeEfficiency: number | undefined;
      let relativeEfficiencyCol: number | undefined;
      let relativeEfficiencyCrd: number | undefined;
      if (msE > 0 && dfE > 0) {
        const dfRb = (t - 1) * (t - 1);
        const dfAdj = ((dfE + 1) * (dfRb + 3)) / ((dfE + 3) * (dfRb + 1));
        // الف) ردیف‌ها به عنوان بلوک (ستون‌ها در خطا ادغام می‌شوند)
        const msERbRow = (dfC * msC + (dfTr + dfE) * msE) / (dfC + dfTr + dfE);
        const reRows = (msERbRow / msE) * dfAdj;
        // ب) ستون‌ها به عنوان بلوک (ردیف‌ها در خطا ادغام می‌شوند)
        const msERbCol = (dfR * msR + (dfTr + dfE) * msE) / (dfR + dfTr + dfE);
        const reCols = (msERbCol / msE) * dfAdj;
        // ج) نسبت به طرح کاملاً تصادفی CRD (بخش ۵-۸، ص ۱۳۴)
        const reCrd = (msR + msC + (t - 1) * msE) / ((t + 1) * msE);
        relativeEfficiency = Math.round(reRows * 10000) / 100;
        relativeEfficiencyCol = Math.round(reCols * 10000) / 100;
        relativeEfficiencyCrd = Math.round(reCrd * 10000) / 100;
      }

      const formulaSteps: NumericalFormulaStep[] = [
        {
          label: 'ضریب تصحیح مربع لاتین',
          symbol: 'CF',
          formulaTex: 'CF = \\frac{G^2}{r^2}',
          calculationStr: `CF = (${G.toFixed(2)})² ÷ ${N}`,
          resultValue: Math.round(CF * 1e4) / 1e4,
          bookNote: 'کتاب دکتر پیغمبری، بخش ۵-۵، ص ۱۳۰',
          bookPage: 130,
        },
        {
          label: 'مجموع مربعات کل',
          symbol: 'SS_{Total}',
          formulaTex: 'SS_{Tot} = \\sum y^2 - CF',
          calculationStr: `${(SST + CF).toFixed(2)} - ${CF.toFixed(2)}`,
          resultValue: Math.round(SST * 1e4) / 1e4,
        },
        {
          label: 'مجموع مربعات سطرها (Rows)',
          symbol: 'SS_{Row}',
          formulaTex: 'SS_R = \\frac{\\sum R_i^2}{r} - CF',
          calculationStr: `${(SSR + CF).toFixed(2)} - ${CF.toFixed(2)}`,
          resultValue: Math.round(SSR * 1e4) / 1e4,
        },
        {
          label: 'مجموع مربعات ستون‌ها (Columns)',
          symbol: 'SS_{Column}',
          formulaTex: 'SS_C = \\frac{\\sum C_j^2}{r} - CF',
          calculationStr: `${(SSC + CF).toFixed(2)} - ${CF.toFixed(2)}`,
          resultValue: Math.round(SSC * 1e4) / 1e4,
        },
        {
          label: 'مجموع مربعات تیمارها (Treatments)',
          symbol: 'SS_{Treatment}',
          formulaTex: 'SS_{trt} = \\frac{\\sum T_k^2}{r} - CF',
          calculationStr: `${(SStr + CF).toFixed(2)} - ${CF.toFixed(2)}`,
          resultValue: Math.round(SStr * 1e4) / 1e4,
        },
        {
          label: 'آماره F تیمارها',
          symbol: 'F_{trt}',
          formulaTex: 'F = \\frac{MS_{trt}}{MS_E}',
          calculationStr: `${msTr.toFixed(3)} ÷ ${msE.toFixed(3)}`,
          resultValue: Math.round(fTr * 1e4) / 1e4,
        },
      ];

      if (relativeEfficiencyCrd != null) {
        formulaSteps.push({
          label: 'سودمندی نسبی مربع لاتین نسبت به CRD',
          symbol: 'RE_{CRD}%',
          formulaTex: 'RE_{CRD} = \\frac{MS_R + MS_C + (r-1)MS_E}{(r+1)MS_E} \\times 100',
          calculationStr: `RE(Row)=${relativeEfficiency?.toFixed(1)}% · RE(Col)=${relativeEfficiencyCol?.toFixed(1)}% · RE(CRD)=${relativeEfficiencyCrd.toFixed(1)}%`,
          resultValue: `${relativeEfficiencyCrd.toFixed(1)}%`,
          bookNote: 'بخش ۵-۷ و ۵-۸، ص ۱۳۳–۱۳۴ کتاب دکتر پیغمبری',
          bookPage: 133,
        });
      }

      out[trait] = {
        traitName: trait,
        cf: Math.round(CF * 1e4) / 1e4,
        grandTotal: Math.round(G * 1e4) / 1e4,
        grandMean: Math.round(grandMean * 1e4) / 1e4,
        cv: Math.round(cv * 100) / 100,
        relativeEfficiency,
        relativeEfficiencyCol,
        relativeEfficiencyCrd,
        missingPlot: missingInfo,
        bookCitation: 'کتاب دکتر پیغمبری، بخش پنجم، ص ۱۳۰ (جدول ۳-۵)',
        bookPage: 130,
        formulaSteps,
        sources: [
          makeSource('ردیف (Row)', dfR, SSR, msR, fR, dfR, dfE, 'σ_e² + r·σ_R²'),
          makeSource('ستون (Column)', dfC, SSC, msC, fC, dfC, dfE, 'σ_e² + r·σ_C²'),
          makeSource('تیمار (Treatment)', dfTr, SStr, msTr, fTr, dfTr, dfE, 'σ_e² + r·σ_t²'),
          errorRow(dfE, Math.max(0, SSE), msE, 'خطای آزمایشی (Error)', 'σ_e²'),
          totalRow(dfTot, SST),
        ],
      };
    });
    return out;
  }

  // ==========================================================
  // ۴) ANOVA — طرح فاکتوریل (Factorial a×b)
  // منطبق بر بخش هشتم کتاب دکتر پیغمبری (ص ۱۹۹-۲۴۵)
  // ==========================================================
  static factorialAnova(data: DataRow[], traits: string[], cfg: ExperimentalConfig): Record<string, AnovaResult> {
    assertValid(data, DesignType.FACTORIAL, cfg);
    const out: Record<string, AnovaResult> = {};
    const a = cfg.factors?.factorA ?? 2, b = cfg.factors?.factorB ?? 2, r = cfg.replications;
    const N = a * b * r;

    traits.forEach(trait => {
      const vals = data.map(d => ({ v: parseFloat(d.values[trait]), fa: d.factorA ?? 1, fb: d.factorB ?? 1, rep: d.rep }))
                       .filter(d => !isNaN(d.v));
      if (vals.length < 4) return;
      const G = sum(vals.map(d => d.v));
      const CF = (G * G) / N;
      const SST = vals.reduce((s, d) => s + d.v * d.v, 0) - CF;
      const aSums: Record<number, number> = {};
      vals.forEach(d => { aSums[d.fa] = (aSums[d.fa] ?? 0) + d.v; });
      const SSA = Object.values(aSums).reduce((s, sm) => s + (sm * sm) / (b * r), 0) - CF;
      const bSums: Record<number, number> = {};
      vals.forEach(d => { bSums[d.fb] = (bSums[d.fb] ?? 0) + d.v; });
      const SSB = Object.values(bSums).reduce((s, sm) => s + (sm * sm) / (a * r), 0) - CF;
      const abSums: Record<string, number> = {};
      vals.forEach(d => { const k = `${d.fa}_${d.fb}`; abSums[k] = (abSums[k] ?? 0) + d.v; });
      const SSAB = Object.values(abSums).reduce((s, sm) => s + (sm * sm) / r, 0) - CF - SSA - SSB;
      const isCrdBase = cfg.factors?.baseDesign === 'CRD';
      const repSums: Record<number, number> = {};
      vals.forEach(d => { repSums[d.rep] = (repSums[d.rep] ?? 0) + d.v; });
      const SSRep = isCrdBase ? 0 : Object.values(repSums).reduce((s, sm) => s + (sm * sm) / (a * b), 0) - CF;
      const SSE = isCrdBase ? (SST - SSA - SSB - SSAB) : (SST - SSA - SSB - SSAB - SSRep);
      const dfA = a - 1, dfB = b - 1, dfAB = (a - 1) * (b - 1), dfRep = r - 1;
      const dfE = isCrdBase ? a * b * (r - 1) : (a * b - 1) * (r - 1), dfTot = N - 1;
      const msA = SSA / dfA, msB = SSB / dfB, msAB = SSAB / dfAB;
      const msRep = !isCrdBase && dfRep > 0 ? SSRep / dfRep : 0;
      const msE = dfE > 0 ? Math.max(0, SSE) / dfE : 0;
      const fA = msE > 0 ? msA / msE : 0, fB = msE > 0 ? msB / msE : 0;
      const fAB = msE > 0 ? msAB / msE : 0, fRep = !isCrdBase && msE > 0 ? msRep / msE : 0;

      const grandMean = G / N;
      const cv = grandMean !== 0 ? (Math.sqrt(Math.max(0, msE)) / Math.abs(grandMean)) * 100 : 0;

      const labelA = cfg.factors?.labelA ? `فاکتور A (${cfg.factors.labelA})` : 'فاکتور A';
      const labelB = cfg.factors?.labelB ? `فاکتور B (${cfg.factors.labelB})` : 'فاکتور B';

      const formulaSteps: NumericalFormulaStep[] = [
        {
          label: 'ضریب تصحیح فاکتوریل',
          symbol: 'CF',
          formulaTex: 'CF = \\frac{G^2}{a \\times b \\times r}',
          calculationStr: `CF = (${G.toFixed(2)})² ÷ ${N}`,
          resultValue: Math.round(CF * 1e4) / 1e4,
          bookNote: isCrdBase ? 'کتاب دکتر پیغمبری، بخش ۸-۵، ص ۲۰۹ (طرح پایه CRD)' : 'کتاب دکتر پیغمبری، بخش ۸-۵، ص ۲۱۹ (طرح پایه RCBD)',
          bookPage: isCrdBase ? 209 : 219,
        },
        {
          label: 'مجموع مربعات فاکتور A',
          symbol: 'SS_A',
          formulaTex: 'SS_A = \\frac{\\sum A_i^2}{b \\times r} - CF',
          calculationStr: `${(SSA + CF).toFixed(2)} - ${CF.toFixed(2)}`,
          resultValue: Math.round(SSA * 1e4) / 1e4,
        },
        {
          label: 'مجموع مربعات فاکتور B',
          symbol: 'SS_B',
          formulaTex: 'SS_B = \\frac{\\sum B_j^2}{a \\times r} - CF',
          calculationStr: `${(SSB + CF).toFixed(2)} - ${CF.toFixed(2)}`,
          resultValue: Math.round(SSB * 1e4) / 1e4,
        },
        {
          label: 'مجموع مربعات اثر متقابل A×B',
          symbol: 'SS_{AB}',
          formulaTex: 'SS_{AB} = \\frac{\\sum (AB)_{ij}^2}{r} - CF - SS_A - SS_B',
          calculationStr: `${(SSAB + SSA + SSB + CF).toFixed(2)} - ${CF.toFixed(2)} - ${SSA.toFixed(2)} - ${SSB.toFixed(2)}`,
          resultValue: Math.round(SSAB * 1e4) / 1e4,
        },
        {
          label: 'آماره F اثر متقابل A×B',
          symbol: 'F_{AB}',
          formulaTex: 'F_{AB} = \\frac{MS_{AB}}{MS_E}',
          calculationStr: `${msAB.toFixed(3)} ÷ ${msE.toFixed(3)}`,
          resultValue: Math.round(fAB * 1e4) / 1e4,
        },
      ];

      const sources: AnovaSource[] = [];
      if (!isCrdBase) {
        sources.push(makeSource('تکرار (Replication)', dfRep, SSRep, msRep, fRep, dfRep, dfE, 'σ_e² + ab·σ_r²'));
      }
      sources.push(
        makeSource(labelA, dfA, SSA, msA, fA, dfA, dfE, 'σ_e² + rb·σ_A²'),
        makeSource(labelB, dfB, SSB, msB, fB, dfB, dfE, 'σ_e² + ra·σ_B²'),
        makeSource('اثر متقابل A×B', dfAB, SSAB, msAB, fAB, dfAB, dfE, 'σ_e² + r·σ_AB²'),
        errorRow(dfE, Math.max(0, SSE), msE, 'خطای آزمایشی (Error)', 'σ_e²'),
        totalRow(dfTot, SST),
      );

      out[trait] = {
        traitName: trait,
        cf: Math.round(CF * 1e4) / 1e4,
        grandTotal: Math.round(G * 1e4) / 1e4,
        grandMean: Math.round(grandMean * 1e4) / 1e4,
        cv: Math.round(cv * 100) / 100,
        bookCitation: isCrdBase
          ? 'کتاب دکتر پیغمبری، بخش هشتم، ص ۲۰۹ (فاکتوریل در قالب CRD — مثال ۲-۸)'
          : 'کتاب دکتر پیغمبری، بخش هشتم، ص ۲۱۹ (فاکتوریل در قالب RCBD — مثال ۴-۸)',
        bookPage: isCrdBase ? 209 : 219,
        formulaSteps,
        sources,
      };
    });
    return out;
  }

  // ==========================================================
  // ۵) ANOVA — طرح کرت‌های خرد شده (Split-Plot)
  // منطبق بر بخش یازدهم کتاب دکتر پیغمبری (ص ۳۱۳-۳۳۸)
  // ==========================================================
  static splitPlotAnova(data: DataRow[], traits: string[], cfg: ExperimentalConfig): Record<string, AnovaResult> {
    assertValid(data, DesignType.SPLIT_PLOT, cfg);
    const out: Record<string, AnovaResult> = {};
    const a = cfg.plots?.mainPlots ?? 2, b = cfg.plots?.subPlots ?? 2, r = cfg.replications;
    const N = a * b * r;

    traits.forEach(trait => {
      const rowsWithVal = data.map(d => ({
        id: d.id,
        v: parseFloat(d.values[trait]),
        fa: d.factorA ?? d.mainPlot ?? 1,
        fb: d.factorB ?? d.subPlot ?? 1,
        rep: d.rep,
        tr: d.treatment,
      }));
      const missingRows = rowsWithVal.filter(d => isNaN(d.v));
      let missingInfo: MissingPlotEstimation | undefined;
      let effectiveDfDeduction = 0;

      // برآورد تک مشاهده گمشده در طرح کرت‌های خردشده (فرمول اندرسون — بخش ۱۱-۷، ص ۳۲۴)
      if (missingRows.length === 1 && r > 1 && b > 1) {
        const miss = missingRows[0];
        const valid = rowsWithVal.filter(d => !isNaN(d.v));
        const P = sum(valid.filter(d => d.rep === miss.rep && d.fa === miss.fa).map(d => d.v));
        const T_ab = sum(valid.filter(d => d.fa === miss.fa && d.fb === miss.fb).map(d => d.v));
        const A_i = sum(valid.filter(d => d.fa === miss.fa).map(d => d.v));
        const estimated = (r * P + b * T_ab - A_i) / ((r - 1) * (b - 1));
        miss.v = estimated;
        effectiveDfDeduction = 1;
        missingInfo = {
          rowId: miss.id,
          treatment: miss.tr,
          rep: miss.rep,
          estimatedValue: Math.round(estimated * 1e4) / 1e4,
          formula: 'Y = [r·W + b·(a_i b_j) - (a_i)] / [(r-1)(b-1)]',
          note: `برآورد مشاهده گمشده در کرت‌های خردشده (فرمول اندرسون): مقدار برآوردی = ${estimated.toFixed(2)} (۱ درجه آزادی از خطای ب و کل کسر شد).`,
          bookNote: 'کتاب دکتر پیغمبری، بخش ۱۱-۷، ص ۳۲۴',
          bookPage: 324,
        };
      }

      const vals = rowsWithVal.filter(d => !isNaN(d.v));
      if (vals.length < 4) return;
      const G = sum(vals.map(d => d.v));
      const CF = (G * G) / N;
      const SST = vals.reduce((s, d) => s + d.v * d.v, 0) - CF;
      const repSums: Record<number, number> = {};
      vals.forEach(d => { repSums[d.rep] = (repSums[d.rep] ?? 0) + d.v; });
      const SSRep = Object.values(repSums).reduce((s, sm) => s + (sm * sm) / (a * b), 0) - CF;
      const aSums: Record<number, number> = {};
      vals.forEach(d => { aSums[d.fa] = (aSums[d.fa] ?? 0) + d.v; });
      const SSA = Object.values(aSums).reduce((s, sm) => s + (sm * sm) / (b * r), 0) - CF;
      const arSums: Record<string, number> = {};
      vals.forEach(d => { const k = `${d.fa}_${d.rep}`; arSums[k] = (arSums[k] ?? 0) + d.v; });
      const SS_AR = Object.values(arSums).reduce((s, sm) => s + (sm * sm) / b, 0) - CF;
      const SSEa = SS_AR - SSRep - SSA;
      const bSums: Record<number, number> = {};
      vals.forEach(d => { bSums[d.fb] = (bSums[d.fb] ?? 0) + d.v; });
      const SSB = Object.values(bSums).reduce((s, sm) => s + (sm * sm) / (a * r), 0) - CF;
      const abSums: Record<string, number> = {};
      vals.forEach(d => { const k = `${d.fa}_${d.fb}`; abSums[k] = (abSums[k] ?? 0) + d.v; });
      const SSAB = Object.values(abSums).reduce((s, sm) => s + (sm * sm) / r, 0) - CF - SSA - SSB;
      const SSEb = SST - SSRep - SSA - Math.max(0, SSEa) - SSB - SSAB;
      const dfRep = r - 1, dfA = a - 1, dfEa = Math.max(1, (r - 1) * (a - 1));
      const dfB = b - 1, dfAB = (a - 1) * (b - 1);
      const dfEb = Math.max(1, a * (r - 1) * (b - 1) - effectiveDfDeduction);
      const dfTot = N - 1 - effectiveDfDeduction;
      const msRep = SSRep / dfRep, msA = SSA / dfA, msEa = Math.max(0, SSEa) / dfEa;
      const msB = SSB / dfB, msAB = SSAB / dfAB, msEb = Math.max(0, SSEb) / dfEb;
      const fRep = msEa > 0 ? msRep / msEa : 0;
      const fA = msEa > 0 ? msA / msEa : 0;
      const fB = msEb > 0 ? msB / msEb : 0;
      const fAB = msEb > 0 ? msAB / msEb : 0;

      const grandMean = G / N;
      const cvA = grandMean !== 0 ? (Math.sqrt(Math.max(0, msEa)) / Math.abs(grandMean)) * 100 : 0;
      const cvB = grandMean !== 0 ? (Math.sqrt(Math.max(0, msEb)) / Math.abs(grandMean)) * 100 : 0;
      const splitPlotErrorNote = msEb > msEa && msEb > 0
        ? `توجه علمی (بخش ۱۱-۵، ص ۳۱۷ کتاب): میانگین مربعات خطای کرت فرعی (MS_Eb = ${msEb.toFixed(4)}) از خطای کرت اصلی (MS_Ea = ${msEa.toFixed(4)}) بزرگ‌تر شده است. این حالت معمولاً نشانه وجود اثر متقابل معنی‌دار بین بلوک و عامل فرعی (R×B) است؛ توصیه می‌شود SS_{RB} با df=${(r - 1) * (b - 1)} از خطای ب تفکیک شود.`
        : undefined;

      const labelMain = cfg.plots?.labelMain ? `عامل اصلی (${cfg.plots.labelMain})` : 'فاکتور اصلی A (Main-Plot)';
      const labelSub = cfg.plots?.labelSub ? `عامل فرعی (${cfg.plots.labelSub})` : 'فاکتور فرعی B (Sub-Plot)';

      // چهار خطای استاندارد مقایسه میانگین در کرت‌های خردشده (بخش ۱۱-۶، ص ۳۲۲-۳۲۳)
      const tA = tCritical(0.05, dfEa);
      const tB = tCritical(0.05, dfEb);
      const seMain = Math.sqrt((2 * msEa) / (r * b));
      const seSub = Math.sqrt((2 * msEb) / (r * a));
      const seSubSameMain = Math.sqrt((2 * msEb) / r);
      const pooledDenom = (b - 1) * msEb + msEa;
      const seMainSameOrDiffSub = Math.sqrt((2 * pooledDenom) / (r * b));
      const tWeighted = pooledDenom > 0 ? ((b - 1) * msEb * tB + msEa * tA) / pooledDenom : tB;

      const splitPlotSE: SplitPlotSE[] = [
        {
          label: 'مقایسه دو میانگین عامل اصلی (A)',
          formula: '√(2·MS_Ea / rb)',
          seDiff: Math.round(seMain * 1e4) / 1e4,
          lsd05: Math.round(tA * seMain * 1e4) / 1e4,
          dfLabel: `df_Ea = ${dfEa}`,
        },
        {
          label: 'مقایسه دو میانگین عامل فرعی (B)',
          formula: '√(2·MS_Eb / ra)',
          seDiff: Math.round(seSub * 1e4) / 1e4,
          lsd05: Math.round(tB * seSub * 1e4) / 1e4,
          dfLabel: `df_Eb = ${dfEb}`,
        },
        {
          label: 'دو میانگین عامل فرعی در یک سطح ثابت از عامل اصلی (a_i b_j - a_i b_k)',
          formula: '√(2·MS_Eb / r)',
          seDiff: Math.round(seSubSameMain * 1e4) / 1e4,
          lsd05: Math.round(tB * seSubSameMain * 1e4) / 1e4,
          dfLabel: `df_Eb = ${dfEb}`,
        },
        {
          label: 'دو میانگین عامل اصلی در یک سطح ثابت یا متفاوت از عامل فرعی (a_i b_j - a_k b_j)',
          formula: '√(2[(b-1)MS_Eb + MS_Ea] / rb)',
          seDiff: Math.round(seMainSameOrDiffSub * 1e4) / 1e4,
          lsd05: Math.round(tWeighted * seMainSameOrDiffSub * 1e4) / 1e4,
          dfLabel: `t* ترکیبی = ${tWeighted.toFixed(3)}`,
        },
      ];

      const formulaSteps: NumericalFormulaStep[] = [
        {
          label: 'ضریب تصحیح کرت‌های خردشده',
          symbol: 'CF',
          formulaTex: 'CF = \\frac{G^2}{a \\times b \\times r}',
          calculationStr: `CF = (${G.toFixed(2)})² ÷ ${N}`,
          resultValue: Math.round(CF * 1e4) / 1e4,
          bookNote: 'کتاب دکتر پیغمبری، بخش ۱۱-۵، ص ۳۱۶',
          bookPage: 316,
        },
        {
          label: 'خطای الف (کرت اصلی)',
          symbol: 'MS_{Ea}',
          formulaTex: 'MS_{Ea} = \\frac{SS_{Ea}}{(r-1)(a-1)}',
          calculationStr: `MS_Ea = ${msEa.toFixed(3)} (df=${dfEa})`,
          resultValue: msEa.toFixed(3),
        },
        {
          label: 'خطای ب (کرت فرعی)',
          symbol: 'MS_{Eb}',
          formulaTex: 'MS_{Eb} = \\frac{SS_{Eb}}{a(r-1)(b-1)}',
          calculationStr: `MS_Eb = ${msEb.toFixed(3)} (df=${dfEb})`,
          resultValue: msEb.toFixed(3),
        },
        {
          label: 'ضریب تغییرات خطای الف (CV_a%)',
          symbol: 'CV_a%',
          formulaTex: 'CV_a = \\frac{\\sqrt{MS_{Ea}}}{\\bar{y}} \\times 100',
          calculationStr: `(√${msEa.toFixed(3)} ÷ ${grandMean.toFixed(2)}) × 100`,
          resultValue: `${cvA.toFixed(2)}%`,
        },
        {
          label: 'ضریب تغییرات خطای ب (CV_b%)',
          symbol: 'CV_b%',
          formulaTex: 'CV_b = \\frac{\\sqrt{MS_{Eb}}}{\\bar{y}} \\times 100',
          calculationStr: `(√${msEb.toFixed(3)} ÷ ${grandMean.toFixed(2)}) × 100`,
          resultValue: `${cvB.toFixed(2)}%`,
        },
      ];

      out[trait] = {
        traitName: trait,
        cf: Math.round(CF * 1e4) / 1e4,
        grandTotal: Math.round(G * 1e4) / 1e4,
        grandMean: Math.round(grandMean * 1e4) / 1e4,
        cv: Math.round(cvB * 100) / 100,
        cvA: Math.round(cvA * 100) / 100,
        cvB: Math.round(cvB * 100) / 100,
        splitPlotSE,
        splitPlotErrorNote,
        missingPlot: missingInfo,
        bookCitation: 'کتاب دکتر پیغمبری، بخش یازدهم، ص ۳۲۰ (جدول ۳-۱۱)',
        bookPage: 320,
        formulaSteps,
        sources: [
          makeSource('تکرار (بلوک)', dfRep, SSRep, msRep, fRep, dfRep, dfEa, 'σ_b² + b·σ_a² + ab·σ_r²'),
          makeSource(labelMain, dfA, SSA, msA, fA, dfA, dfEa, 'σ_a² + rb·σ_A²'),
          errorRow(dfEa, Math.max(0, SSEa), msEa, 'خطای الف (Error a)', 'σ_a²'),
          makeSource(labelSub, dfB, SSB, msB, fB, dfB, dfEb, 'σ_b² + ra·σ_B²'),
          makeSource('اثر متقابل A×B', dfAB, SSAB, msAB, fAB, dfAB, dfEb, 'σ_b² + r·σ_AB²'),
          errorRow(dfEb, Math.max(0, SSEb), msEb, 'خطای ب (Error b)', 'σ_b²'),
          totalRow(dfTot, SST),
        ],
      };
    });
    return out;
  }

  // ==========================================================
  // ۶) مقایسه‌های گروهی ارتوگونال (Orthogonal Contrasts)
  // منطبق بر بخش هفتم کتاب دکتر پیغمبری (ص ۱۷۱-۱۸۸) — پشتیبانی از متعادل و نامتعادل
  // ==========================================================
  static calculateContrasts(
    data: DataRow[],
    trait: string,
    contrasts: { name: string; coeffs: Record<string, number> }[],
    mse: number,
    dfE: number,
    r: number,
  ): OrthogonalContrast[] {
    const tGroups: Record<string, number[]> = {};
    data.forEach(d => {
      const v = parseFloat(d.values[trait]);
      if (!isNaN(v)) {
        if (!tGroups[d.treatment]) tGroups[d.treatment] = [];
        tGroups[d.treatment].push(v);
      }
    });

    return contrasts.map(c => {
      const trts = Object.keys(c.coeffs);
      const counts = trts.map(tr => tGroups[tr]?.length ?? 0).filter(n => n > 0);
      const isBalanced = counts.length > 0 && counts.every(n => n === counts[0]) && (r <= 0 || counts[0] === r);

      let ss = 0;
      if (isBalanced) {
        const effR = counts[0] || r || 1;
        let Q = 0;
        let sumSqC = 0;
        trts.forEach(trt => {
          const coeff = c.coeffs[trt] ?? 0;
          const total = sum(tGroups[trt] ?? []);
          Q += coeff * total;
          sumSqC += coeff * coeff;
        });
        ss = sumSqC > 0 ? (Q * Q) / (effR * sumSqC) : 0;
      } else {
        // حالت نامتعادل (بخش ۷-۲): SS_Q = (Σ c_i * Ȳ_i)² / Σ (c_i² / r_i)
        let L = 0;
        let denom = 0;
        trts.forEach(trt => {
          const coeff = c.coeffs[trt] ?? 0;
          const arr = tGroups[trt] ?? [];
          if (coeff !== 0 && arr.length > 0) {
            L += coeff * mean(arr);
            denom += (coeff * coeff) / arr.length;
          }
        });
        ss = denom > 0 ? (L * L) / denom : 0;
      }

      const df = 1;
      const ms = ss;
      const fCalc = mse > 0 ? ms / mse : 0;
      const pValue = fPValue(fCalc, 1, dfE);
      const significance = getSig(fCalc, 1, dfE);

      return {
        name: c.name,
        coefficients: Object.values(c.coeffs),
        ss: Math.round(ss * 1e4) / 1e4,
        df,
        ms: Math.round(ms * 1e4) / 1e4,
        fCalc: Math.round(fCalc * 1e4) / 1e4,
        pValue: Math.round(pValue * 1e5) / 1e5,
        significance,
      };
    });
  }

  // ==========================================================
  // ۷) مقایسه میانگین تیمارها: Duncan، Tukey HSD، LSD، Dunnett و SNK
  // منطبق بر بخش ۳-۷ کتاب دکتر پیغمبری (ص ۳۵-۴۲)
  // ==========================================================
  static postHoc(
    data: DataRow[], trait: string,
    anova: AnovaResult, method: ComparisonMethod,
    cfg: ExperimentalConfig,
  ): PostHocResult {
    const errRows = anova.sources.filter(s =>
      s.source.includes('خطا') || s.source.toLowerCase().includes('error')
    );
    const errSrc = errRows.length > 1 ? errRows[errRows.length - 1] : errRows[0];
    const treatSrc = anova.sources.find(s =>
      s.source.includes('تیمار') || s.source.includes('Treatment') ||
      s.source.includes('فاکتور اصلی') || s.source.includes('عامل')
    );
    const anySigSrc = anova.sources.find(s =>
      !s.source.includes('کل') && !s.source.includes('Total') &&
      !s.source.includes('خطا') && !s.source.toLowerCase().includes('error') &&
      !s.source.includes('تکرار') && !s.source.includes('Replication') &&
      !s.source.includes('بلوک') && !s.source.includes('Block') &&
      !s.source.includes('ردیف') && !s.source.includes('ستون') &&
      s.significance !== 'ns' && s.fCalc > 0
    );
    const mse = errSrc?.ms ?? 1;
    const dfE = errSrc?.df ?? 1;
    const isSignificant = (treatSrc ? treatSrc.significance !== 'ns' : false) || (!!anySigSrc);

    const tMeans: Record<string, number[]> = {};
    let missingInjected = false;
    data.forEach(d => {
      const raw = parseFloat(d.values[trait]);
      let v = raw;
      if (isNaN(v) && anova.missingPlot && !missingInjected) {
        const matchById = anova.missingPlot.rowId && d.id === anova.missingPlot.rowId;
        const matchByMeta = !anova.missingPlot.rowId &&
          d.treatment === anova.missingPlot.treatment &&
          (anova.missingPlot.rep == null || d.rep === anova.missingPlot.rep) &&
          (anova.missingPlot.row == null || d.row === anova.missingPlot.row) &&
          (anova.missingPlot.col == null || d.col === anova.missingPlot.col);
        if (matchById || matchByMeta) {
          v = anova.missingPlot.estimatedValue;
          missingInjected = true;
        }
      }
      if (!isNaN(v)) {
        if (!tMeans[d.treatment]) tMeans[d.treatment] = [];
        tMeans[d.treatment].push(v);
      }
    });

    const meansList = Object.keys(tMeans).map(k => ({
      name: k,
      mean: mean(tMeans[k]),
      n: tMeans[k].length,
    })).sort((a, b) => b.mean - a.mean);

    const k = meansList.length;
    const r = meansList.length > 0 && meansList.every(m => m.n === meansList[0].n)
      ? meansList[0].n
      : (cfg.replications || 3);

    // آزمون دانت (Dunnett's Test) - مقایسه دقیق با شاهد (بخش ۳-۷-۵ ص ۴۲ و جدول ۱۰ ص ۳۹۰)
    if (method === 'DUNNETT') {
      const control = meansList.find(m =>
        m.name.includes('شاهد') || m.name.toLowerCase().includes('control') || m.name.toLowerCase().includes('check')
      ) || meansList[meansList.length - 1];

      const numComp = Math.max(1, k - 1);
      const tPrime = dunnettCritical(0.05, numComp, dfE, true);
      const baseCritVal = tPrime * Math.sqrt((2 * mse) / Math.max(1, control.n || r));

      const dunnettGroups: MeanGroup[] = meansList.map(m => {
        const diff = Math.round((m.mean - control.mean) * 1e4) / 1e4;
        const pairSeDiff = (m.n > 0 && control.n > 0)
          ? Math.sqrt(mse * (1 / m.n + 1 / control.n))
          : Math.sqrt((2 * mse) / Math.max(1, r));
        const pairCrit = tPrime * pairSeDiff;
        const isDiff = m.name !== control.name && Math.abs(m.mean - control.mean) > pairCrit;
        return {
          name: m.name,
          mean: m.mean,
          letter: m.name === control.name ? '(شاهد)' : (isDiff ? '*' : 'ns'),
          repCount: m.n,
          diffWithControl: diff,
          isDifferentFromControl: isDiff,
        };
      });

      return {
        traitName: trait,
        method: 'DUNNETT',
        groups: dunnettGroups,
        isSignificant,
        mse,
        dfE,
        criticalValue: Math.round(baseCritVal * 1e4) / 1e4,
        controlName: control.name,
      };
    }

    const groups = StatsEngine._assignLetters(meansList, mse, dfE, r, method, k);

    // تشکیل جدول LSR دانکن یا SNK بر اساس بخش ۳-۷ کتاب پیغمبری (ص ۳۸ و ۴۱)
    const lsrTable: Record<number, number> = {};
    if (method === 'DUNCAN' || method === 'SNK') {
      for (let span = 2; span <= k; span++) {
        lsrTable[span] = Math.round(StatsEngine._critDiff(span, mse, dfE, r, method, k) * 1000) / 1000;
      }
    }

    const singleCrit = method === 'TUKEY'
      ? StatsEngine._critDiff(k, mse, dfE, r, 'TUKEY', k)
      : method === 'LSD'
      ? StatsEngine._critDiff(2, mse, dfE, r, 'LSD', k)
      : undefined;

    return {
      traitName: trait,
      method,
      groups,
      isSignificant,
      mse,
      dfE,
      criticalValue: singleCrit ? Math.round(singleCrit * 1e4) / 1e4 : undefined,
      lsrTable: Object.keys(lsrTable).length ? lsrTable : undefined,
    };
  }

  private static _assignLetters(
    means: { name: string; mean: number; n: number }[],
    mse: number, dfE: number, r: number,
    method: ComparisonMethod, k: number,
  ): MeanGroup[] {
    const n = means.length;
    if (n === 1) return [{ name: means[0].name, mean: means[0].mean, letter: 'a', repCount: means[0].n }];

    const ns: boolean[][] = Array.from({ length: n }, () => new Array(n).fill(false));
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const span = j - i + 1;
        // میانگین هارمونیک تکرارهای واقعی هر جفت (هم برای متعادل و هم برای نامتعادل دقیق است)
        const effectiveR = (means[i].n > 0 && means[j].n > 0)
          ? 2 / (1 / means[i].n + 1 / means[j].n)
          : r;
        const crit = StatsEngine._critDiff(span, mse, dfE, effectiveR, method, k);
        const same = Math.abs(means[i].mean - means[j].mean) <= crit;
        ns[i][j] = ns[j][i] = same;
      }
    }

    const cliques: number[][] = [];
    const expand = (R: number[], P: number[], X: number[]): void => {
      if (cliques.length > 60) return;
      if (P.length === 0 && X.length === 0) { cliques.push([...R]); return; }
      let pivot = -1, best = -1;
      for (const u of [...P, ...X]) {
        let deg = 0;
        for (const v of P) if (ns[u][v]) deg++;
        if (deg > best) { best = deg; pivot = u; }
      }
      const Pn = [...P], Xn = [...X];
      for (const v of P.filter(x => pivot < 0 || !ns[pivot][x])) {
        expand([...R, v], Pn.filter(x => x !== v && ns[v][x]), Xn.filter(x => x !== v && ns[v][x]));
        const idx = Pn.indexOf(v);
        if (idx >= 0) Pn.splice(idx, 1);
        Xn.push(v);
      }
    };
    expand([], means.map((_, i) => i), []);

    const seen = new Set<string>();
    const cols: number[][] = [];
    for (const c of cliques.sort((a, b) => Math.min(...a) - Math.min(...b) || b.length - a.length)) {
      const key = [...c].sort((a, b) => a - b).join(',');
      if (!seen.has(key)) { seen.add(key); cols.push(c); }
    }

    const alpha = 'abcdefghijklmnopqrstuvwxyz';
    const letters: string[][] = Array.from({ length: n }, () => []);
    cols.forEach((clique, idx) => {
      const letter = alpha[idx % 26];
      clique.forEach(i => letters[i].push(letter));
    });

    return means.map((m, idx) => ({
      name: m.name,
      mean: m.mean,
      letter: letters[idx].sort().join('') || 'a',
      repCount: m.n,
    }));
  }

  private static _critDiff(
    span: number, mse: number, dfE: number,
    r: number, method: ComparisonMethod, k: number,
  ): number {
    const se = Math.sqrt(mse / Math.max(1, r));
    if (method === 'DUNCAN') {
      const alphaR = 1 - Math.pow(0.95, span - 1);
      const q = qCritical(alphaR, span, dfE);
      return q * se;
    }
    if (method === 'TUKEY') {
      const q = qCritical(0.05, k, dfE);
      return q * se;
    }
    if (method === 'LSD') {
      const t = tCritical(0.05, dfE);
      return t * Math.sqrt(2) * se;
    }
    if (method === 'SNK') {
      const q = qCritical(0.05, span, dfE);
      return q * se;
    }
    if (method === 'DUNNETT') {
      const tPrime = dunnettCritical(0.05, Math.max(1, k - 1), dfE, true);
      return tPrime * Math.sqrt(2) * se;
    }
    return 0;
  }

  // ==========================================================
  // ۸) تولید کدهای نرم‌افزارهای SAS، R، SPSS و MSTAT-C
  // منطبق بر کدهای درج‌شده در کتاب دکتر پیغمبری (ص ۵۳، ۱۰۵، ۱۴۳، ۱۸۳، ۲۳۱، ۲۷۸، ۳۰۳، ۳۲۶)
  // ==========================================================
  static generateSoftwareCode(
    data: DataRow[],
    traits: string[],
    designType: DesignType,
    config: ExperimentalConfig,
    anovaResults: Record<string, AnovaResult>
  ): SoftwareCodePack {
    const mainTrait = traits[0] || 'yield';
    const safeTrait = mainTrait.replace(/[^A-Za-z0-9_]/g, '_') || 'yield';
    const anova = anovaResults[mainTrait];
    const isFacCrd = designType === DesignType.FACTORIAL && config.factors?.baseDesign === 'CRD';

    let sasDataStep = '';
    let sasModelStep = '';
    let rScript = '';
    let spssSyntax = '';
    let mstatCode = '';
    let bookCitation = '';

    const numOrDot = (v: string | undefined) => {
      const n = parseFloat(String(v ?? ''));
      return isNaN(n) ? '.' : String(n);
    };
    const numOrNA = (v: string | undefined) => {
      const n = parseFloat(String(v ?? ''));
      return isNaN(n) ? 'NA' : String(n);
    };

    const datalines = data.slice(0, 60).map(d => {
      const v = numOrDot(d.values[mainTrait]);
      const safeTrt = String(d.treatment || 'T').trim().replace(/\s+/g, '_');
      if (designType === DesignType.CRD || designType === DesignType.RCBD) {
        return `  ${d.rep}  ${safeTrt}  ${v}`;
      } else if (designType === DesignType.LSD) {
        return `  ${d.row ?? d.rep}  ${d.col ?? 1}  ${safeTrt}  ${v}`;
      } else if (designType === DesignType.FACTORIAL) {
        return `  ${d.rep}  ${d.factorA ?? 1}  ${d.factorB ?? 1}  ${v}`;
      } else {
        return `  ${d.rep}  ${d.factorA ?? d.mainPlot ?? 1}  ${d.factorB ?? d.subPlot ?? 1}  ${v}`;
      }
    }).join('\n');

    if (designType === DesignType.CRD) {
      bookCitation = 'بخش سوم، ص ۵۳ کتاب دکتر پیغمبری (برنامه SAS برای طرح کاملاً تصادفی)';
      sasDataStep = `DATA CRD_EXP;\n  INPUT rep trt $ ${safeTrait};\n  DATALINES;\n${datalines}\n;`;
      sasModelStep = `PROC GLM DATA=CRD_EXP;\n  CLASS trt;\n  MODEL ${safeTrait} = trt;\n  MEANS trt / DUNCAN TUKEY LSD LINES;\nRUN;\nQUIT;`;
      rScript = `# تحلیل طرح کاملاً تصادفی (CRD) در زبان R\nlibrary(agricolae)\n\ndata <- data.frame(\n  rep = c(${data.map(d => d.rep).join(',')}),\n  trt = factor(c(${data.map(d => `"${d.treatment}"`).join(',')})),\n  ${safeTrait} = c(${data.map(d => numOrNA(d.values[mainTrait])).join(',')})\n)\n\nmodel <- aov(${safeTrait} ~ trt, data = data)\nsummary(model)\ncv.model(model)\n\n# آزمون مقایسه میانگین دانکن و توکی\nduncan.test(model, "trt", alpha = 0.05, console = TRUE)\nHSD.test(model, "trt", alpha = 0.05, console = TRUE)`;
      spssSyntax = `GLM ${safeTrait} BY trt\n  /DESIGN = trt\n  /POSTHOC = trt(DUNCAN TUKEY LSD).`;
      mstatCode = `FUNCTION: FACTOR (CRD)\nVARIABLES: TRT (1-${config.treatments}), ${safeTrait}\nCOMMAND: RANGE (DUNCAN, ALPHA=0.05)`;

    } else if (designType === DesignType.RCBD) {
      bookCitation = 'بخش چهارم، ص ۱۰۵ کتاب دکتر پیغمبری (برنامه SAS برای طرح بلوک‌های کامل تصادفی)';
      sasDataStep = `DATA BLOCK_EXP;\n  INPUT block trt $ ${safeTrait};\n  DATALINES;\n${datalines}\n;`;
      sasModelStep = `PROC GLM DATA=BLOCK_EXP;\n  CLASS block trt;\n  MODEL ${safeTrait} = block trt;\n  MEANS trt / DUNCAN TUKEY LSD LINES;\nRUN;\nQUIT;`;
      rScript = `# تحلیل طرح بلوک‌های کامل تصادفی (RCBD) در زبان R\nlibrary(agricolae)\n\ndata <- data.frame(\n  block = factor(c(${data.map(d => d.rep).join(',')})),\n  trt = factor(c(${data.map(d => `"${d.treatment}"`).join(',')})),\n  ${safeTrait} = c(${data.map(d => numOrNA(d.values[mainTrait])).join(',')})\n)\n\nmodel <- aov(${safeTrait} ~ block + trt, data = data)\nsummary(model)\ncv.model(model)\n\n# مقایسه میانگین دانکن و توکی\nduncan.test(model, "trt", alpha = 0.05, console = TRUE)\nHSD.test(model, "trt", alpha = 0.05, console = TRUE)`;
      spssSyntax = `GLM ${safeTrait} BY block trt\n  /DESIGN = block trt\n  /POSTHOC = trt(DUNCAN TUKEY LSD).`;
      mstatCode = `FUNCTION: RCBD\nVARIABLES: BLOCK, TRT, ${safeTrait}\nCOMMAND: RANGE (DUNCAN, 5PCT)`;

    } else if (designType === DesignType.LSD) {
      bookCitation = 'بخش پنجم، ص ۱۴۳ کتاب دکتر پیغمبری (برنامه SAS برای طرح مربع لاتین)';
      sasDataStep = `DATA LATIN_SQUARE;\n  INPUT row col trt $ ${safeTrait};\n  DATALINES;\n${datalines}\n;`;
      sasModelStep = `PROC GLM DATA=LATIN_SQUARE;\n  CLASS row col trt;\n  MODEL ${safeTrait} = row col trt;\n  MEANS trt / DUNCAN TUKEY LINES;\nRUN;\nQUIT;`;
      rScript = `# تحلیل طرح مربع لاتین (LSD) در زبان R\nlibrary(agricolae)\n\ndata <- data.frame(\n  row = factor(c(${data.map(d => d.row ?? d.rep).join(',')})),\n  col = factor(c(${data.map(d => d.col ?? 1).join(',')})),\n  trt = factor(c(${data.map(d => `"${d.treatment}"`).join(',')})),\n  ${safeTrait} = c(${data.map(d => numOrNA(d.values[mainTrait])).join(',')})\n)\n\nmodel <- aov(${safeTrait} ~ row + col + trt, data = data)\nsummary(model)\ncv.model(model)\nduncan.test(model, "trt", alpha = 0.05, console = TRUE)`;
      spssSyntax = `GLM ${safeTrait} BY row col trt\n  /DESIGN = row col trt\n  /POSTHOC = trt(DUNCAN TUKEY).`;
      mstatCode = `FUNCTION: LATIN SQUARE\nVARIABLES: ROW, COL, TRT, ${safeTrait}\nRUN`;

    } else if (designType === DesignType.FACTORIAL) {
      bookCitation = isFacCrd
        ? 'بخش هشتم، ص ۲۰۹ کتاب دکتر پیغمبری (برنامه SAS برای فاکتوریل در قالب CRD)'
        : 'بخش هشتم، ص ۲۳۱ کتاب دکتر پیغمبری (برنامه SAS برای آزمایش فاکتوریل در قالب RCBD)';
      sasDataStep = `DATA FACTORIAL_EXP;\n  INPUT rep factorA factorB ${safeTrait};\n  DATALINES;\n${datalines}\n;`;
      sasModelStep = isFacCrd
        ? `PROC GLM DATA=FACTORIAL_EXP;\n  CLASS factorA factorB;\n  MODEL ${safeTrait} = factorA factorB factorA*factorB;\n  MEANS factorA factorB factorA*factorB / DUNCAN LINES;\nRUN;\nQUIT;`
        : `PROC GLM DATA=FACTORIAL_EXP;\n  CLASS rep factorA factorB;\n  MODEL ${safeTrait} = rep factorA factorB factorA*factorB;\n  MEANS factorA factorB factorA*factorB / DUNCAN LINES;\nRUN;\nQUIT;`;
      rScript = `# تحلیل آزمایش فاکتوریل (${isFacCrd ? 'پایه CRD' : 'پایه RCBD'}) در زبان R\nlibrary(agricolae)\n\ndata <- data.frame(\n  rep = factor(c(${data.map(d => d.rep).join(',')})),\n  factorA = factor(c(${data.map(d => d.factorA ?? 1).join(',')})),\n  factorB = factor(c(${data.map(d => d.factorB ?? 1).join(',')})),\n  ${safeTrait} = c(${data.map(d => numOrNA(d.values[mainTrait])).join(',')})\n)\n\nmodel <- aov(${safeTrait} ~ ${isFacCrd ? 'factorA * factorB' : 'rep + factorA * factorB'}, data = data)\nsummary(model)\ncv.model(model)\nduncan.test(model, c("factorA", "factorB"), alpha = 0.05, console = TRUE)`;
      spssSyntax = isFacCrd
        ? `GLM ${safeTrait} BY factorA factorB\n  /DESIGN = factorA factorB factorA*factorB.`
        : `GLM ${safeTrait} BY rep factorA factorB\n  /DESIGN = rep factorA factorB factorA*factorB.`;
      mstatCode = `FUNCTION: FACTOR 2-WAY (${isFacCrd ? 'CRD' : 'RCBD'})\nFACTORS: A, B\nREPS: REP\nVARIABLE: ${safeTrait}`;

    } else {
      // Split Plot
      bookCitation = 'بخش یازدهم، ص ۳۲۶ کتاب دکتر پیغمبری (برنامه SAS برای طرح کرت‌های خردشده Split-Plot)';
      sasDataStep = `DATA SPLIT_PLOT;\n  INPUT block mainPlot subPlot ${safeTrait};\n  DATALINES;\n${datalines}\n;`;
      sasModelStep = `PROC GLM DATA=SPLIT_PLOT;\n  CLASS block mainPlot subPlot;\n  MODEL ${safeTrait} = block mainPlot block*mainPlot subPlot mainPlot*subPlot;\n  TEST H=block mainPlot E=block*mainPlot;\n  MEANS mainPlot / DUNCAN E=block*mainPlot;\n  MEANS subPlot mainPlot*subPlot / DUNCAN;\nRUN;\nQUIT;`;
      rScript = `# تحلیل طرح کرت‌های خردشده (Split-Plot) در زبان R\nlibrary(agricolae)\n\ndata <- data.frame(\n  block = factor(c(${data.map(d => d.rep).join(',')})),\n  mainPlot = factor(c(${data.map(d => d.factorA ?? d.mainPlot ?? 1).join(',')})),\n  subPlot = factor(c(${data.map(d => d.factorB ?? d.subPlot ?? 1).join(',')})),\n  ${safeTrait} = c(${data.map(d => numOrNA(d.values[mainTrait])).join(',')})\n)\n\nmodel <- with(data, sp.plot(block, mainPlot, subPlot, ${safeTrait}))\n# یا با aov استاندارد:\naov_sp <- aov(${safeTrait} ~ block + mainPlot * subPlot + Error(block:mainPlot), data = data)\nsummary(aov_sp)`;
      spssSyntax = `GLM ${safeTrait} BY block mainPlot subPlot\n  /DESIGN = block mainPlot block*mainPlot subPlot mainPlot*subPlot.`;
      mstatCode = `FUNCTION: SPLIT-PLOT\nMAIN: A (WITH BLOCK)\nSUB: B\nVARIABLE: ${safeTrait}`;
    }

    const bookPage =
      designType === DesignType.CRD ? 53 :
      designType === DesignType.RCBD ? 105 :
      designType === DesignType.LSD ? 143 :
      designType === DesignType.FACTORIAL ? (isFacCrd ? 209 : 231) : 326;

    const fullSas = `/* ========================================================================= */\n/* سامانه آماری SmartAgri — کد استاندارد SAS */\n/* مرجع: ${bookCitation} */\n/* ========================================================================= */\n\n${sasDataStep}\n\n${sasModelStep}`;
    const cleanSas = `/* ========================================================================= */\n/* سامانه آماری SmartAgri — کد استاندارد SAS (PROC GLM) */\n/* ========================================================================= */\n\n${sasDataStep}\n\n${sasModelStep}`;

    // شبیه‌سازی دقیق خروجی استاندارد ترمینال SAS (The SAS System)
    // در Split-Plot خطای باقیمانده PROC GLM برابر خطای ب (آخرین ردیف خطا) است و خطای الف جزء مدل می‌آید
    const errRows = anova?.sources.filter(s => s.source.includes('خطا') || s.source.toLowerCase().includes('error')) ?? [];
    const errSrc = errRows.length > 0 ? errRows[errRows.length - 1] : undefined;
    const totSrc = anova?.sources.find(s => s.source.includes('کل') || s.source.includes('Total'));
    const modelDf = Math.max(1, (totSrc?.df ?? 8) - (errSrc?.df ?? 4));
    const modelSs = Math.max(0, (totSrc?.ss ?? 3) - (errSrc?.ss ?? 0.2));
    const modelMs = modelSs / modelDf;
    const modelF = (errSrc && errSrc.ms > 0) ? modelMs / errSrc.ms : 0;
    const modelP = (errSrc && errSrc.df > 0 && modelF > 0) ? fPValue(modelF, modelDf, errSrc.df) : 1;
    const modelPStr = modelP < 0.0001 ? '<.0001' : modelP.toFixed(4);
    const rSq = (totSrc && errSrc && totSrc.ss > 0) ? Math.max(0, Math.min(1, 1 - errSrc.ss / totSrc.ss)).toFixed(6) : '0.000000';
    const rootMse = errSrc ? Math.sqrt(Math.max(0, errSrc.ms)).toFixed(5) : '0.00000';
    const cvVal = anova?.cv != null ? anova.cv.toFixed(4) : '0.0000';
    const depMean = anova?.grandMean != null ? anova.grandMean.toFixed(5) : '0.00000';

    let sasSimulatedOutput = `
                               The SAS System
                           The GLM Procedure

Dependent Variable: ${safeTrait}

                                      Sum of
Source                      DF       Squares   Mean Square  F Value   Pr > F

Model                     ${String(modelDf).padStart(4, ' ')}  ${modelSs.toFixed(6).padStart(12, ' ')}  ${modelMs.toFixed(6).padStart(12, ' ')}  ${modelF.toFixed(2).padStart(7, ' ')}  ${modelPStr.padStart(7, ' ')}
Error                     ${String(errSrc?.df ?? 0).padStart(4, ' ')}  ${(errSrc?.ss ?? 0).toFixed(6).padStart(12, ' ')}  ${(errSrc?.ms ?? 0).toFixed(6).padStart(12, ' ')}
Corrected Total           ${String(totSrc?.df ?? 0).padStart(4, ' ')}  ${(totSrc?.ss ?? 0).toFixed(6).padStart(12, ' ')}

      R-Square     Coeff Var      Root MSE    ${safeTrait} Mean
      ${rSq}      ${cvVal}      ${rootMse}          ${depMean}
`;

    if (anova) {
      sasSimulatedOutput += `\nSource                      DF     Type III SS   Mean Square  F Value   Pr > F\n`;
      anova.sources.filter(s => !s.source.includes('کل') && s !== errSrc).forEach(s => {
        const namePadded = s.source.replace(/\(.*?\)/g, '').trim().padEnd(26, ' ');
        const dfStr = s.df.toString().padStart(4, ' ');
        const ssStr = s.ss.toFixed(6).padStart(14, ' ');
        const msStr = s.ms.toFixed(6).padStart(13, ' ');
        const fStr = s.fCalc > 0 ? s.fCalc.toFixed(2).padStart(8, ' ') : '       -';
        const pStr = s.fCalc > 0 ? (s.pValue < 0.0001 ? '<.0001' : s.pValue.toFixed(4)).padStart(9, ' ') : '        -';
        sasSimulatedOutput += `${namePadded}${dfStr}${ssStr}${msStr}${fStr}${pStr}\n`;
      });
    }

    return {
      sasCode: fullSas,
      sasCodeClean: cleanSas,
      sasOutput: sasSimulatedOutput,
      rCode: rScript,
      spssCode: spssSyntax,
      mstatCode,
      bookCitation,
      bookPage,
    };
  }

  // ==========================================================
  // ۹) تبدیل داده‌ها (Data Transformations)
  // بر اساس بخش ششم کتاب دکتر پیغمبری (ص ۱۶۵-۱۷۰)
  // ==========================================================
  static transformData(data: DataRow[], trait: string, type: 'log' | 'sqrt' | 'arcsin' | 'reciprocal'): DataRow[] {
    return data.map(d => {
      const v = parseFloat(d.values[trait]);
      if (isNaN(v)) return d;
      let newVal = v;
      if (type === 'log') {
        newVal = Math.log10(v + 1);
      } else if (type === 'sqrt') {
        newVal = Math.sqrt(v >= 0 ? v + 0.5 : 0);
      } else if (type === 'arcsin') {
        const prop = v > 1 ? v / 100 : v;
        const clamped = Math.max(0, Math.min(1, prop));
        newVal = (Math.asin(Math.sqrt(clamped)) * 180) / Math.PI;
      } else if (type === 'reciprocal') {
        newVal = v !== 0 ? 1 / v : 0;
      }
      return {
        ...d,
        values: {
          ...d.values,
          [trait]: (Math.round(newVal * 1e6) / 1e6).toString(),
        },
      };
    });
  }

  // ==========================================================
  // ۱۰) ماتریس همبستگی پیرسون و رگرسیون خطی
  // ==========================================================
  private static _pairs(data: DataRow[], t1: string, t2: string): { x: number[]; y: number[] } {
    const x: number[] = [], y: number[] = [];
    data.forEach(d => {
      const v1 = parseFloat(d.values[t1]), v2 = parseFloat(d.values[t2]);
      if (!isNaN(v1) && !isNaN(v2)) { x.push(v1); y.push(v2); }
    });
    return { x, y };
  }

  static correlationMatrix(data: DataRow[], traits: string[]): CorrelationMatrix {
    const matrix: CorrelationMatrix['matrix'] = {};
    traits.forEach(t1 => {
      matrix[t1] = {};
      traits.forEach(t2 => {
        if (t1 === t2) { matrix[t1][t2] = { r: 1, significance: 'ns', pValue: 0 }; return; }
        const { x: xv, y: yv } = StatsEngine._pairs(data, t1, t2);
        const n = xv.length;
        if (n < 2) { matrix[t1][t2] = { r: 0, significance: 'ns', pValue: 1 }; return; }
        const mx = mean(xv), my = mean(yv);
        let sxy = 0, sxx = 0, syy = 0;
        for (let i = 0; i < n; i++) {
          sxy += (xv[i] - mx) * (yv[i] - my);
          sxx += (xv[i] - mx) ** 2;
          syy += (yv[i] - my) ** 2;
        }
        const denom = Math.sqrt(sxx * syy);
        const r = denom === 0 ? 0 : sxy / denom;
        const df = n - 2;
        let p = 1;
        if (df > 0 && Math.abs(r) < 1) {
          const t = Math.abs(r) * Math.sqrt(df / (1 - r * r));
          p = df > 0 ? fPValue(t * t, 1, df) : 1;
        }
        matrix[t1][t2] = {
          r: Math.round(r * 10000) / 10000,
          significance: p < 0.01 ? '**' : p < 0.05 ? '*' : 'ns',
          pValue: Math.round(p * 10000) / 10000,
        };
      });
    });
    return { traits, matrix };
  }

  static regression(data: DataRow[], xTrait: string, yTrait: string): RegressionResult {
    const { x: xv, y: yv } = StatsEngine._pairs(data, xTrait, yTrait);
    const n = xv.length;
    if (n < 2) {
      return { independentTrait: xTrait, dependentTrait: yTrait, slope: 0, intercept: 0, rSquare: 0, equation: 'داده کافی نیست' };
    }
    const mx = mean(xv), my = mean(yv);
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < n; i++) {
      sxy += (xv[i] - mx) * (yv[i] - my);
      sxx += (xv[i] - mx) ** 2;
      syy += (yv[i] - my) ** 2;
    }
    const slope = sxx === 0 ? 0 : sxy / sxx;
    const intercept = my - slope * mx;
    const rSquare = (sxx === 0 || syy === 0) ? 0 : (sxy * sxy) / (sxx * syy);
    return {
      independentTrait: xTrait, dependentTrait: yTrait,
      slope: Math.round(slope * 10000) / 10000,
      intercept: Math.round(intercept * 10000) / 10000,
      rSquare: Math.round(rSquare * 10000) / 10000,
      equation: `ŷ = ${intercept.toFixed(4)} + ${slope.toFixed(4)}x`,
    };
  }

  /**
   * برازش منحنی پاسخ درجه دوم (Quadratic Response Surface: ŷ = a + bx + cx²)
   * و محاسبه نقطه بهینه (حداکثر یا حداقل) — بخش نهم کتاب (ص ۲۶۶)
   */
  static polynomialResponse(data: DataRow[], xTrait: string, yTrait: string): PolynomialResponseResult | null {
    const { x: xv, y: yv } = StatsEngine._pairs(data, xTrait, yTrait);
    const n = xv.length;
    if (n < 3) return null;
    const distinctX = new Set(xv);
    if (distinctX.size < 3) return null;

    let sx = 0, sx2 = 0, sx3 = 0, sx4 = 0;
    let sy = 0, sxy = 0, sx2y = 0;
    for (let i = 0; i < n; i++) {
      const x = xv[i], y = yv[i];
      const x2 = x * x;
      sx += x; sx2 += x2; sx3 += x2 * x; sx4 += x2 * x2;
      sy += y; sxy += x * y; sx2y += x2 * y;
    }

    // حل دستگاه معادلات نرمال ۳×۳ با حذف گاوسی و محورگیری جزئی
    const A = [
      [n,   sx,  sx2, sy],
      [sx,  sx2, sx3, sxy],
      [sx2, sx3, sx4, sx2y],
    ];
    for (let col = 0; col < 3; col++) {
      let pivot = col;
      for (let row = col + 1; row < 3; row++) {
        if (Math.abs(A[row][col]) > Math.abs(A[pivot][col])) pivot = row;
      }
      if (Math.abs(A[pivot][col]) < 1e-12) return null;
      if (pivot !== col) { const tmp = A[col]; A[col] = A[pivot]; A[pivot] = tmp; }
      for (let row = col + 1; row < 3; row++) {
        const factor = A[row][col] / A[col][col];
        for (let k = col; k < 4; k++) A[row][k] -= factor * A[col][k];
      }
    }
    const coef = [0, 0, 0];
    for (let i = 2; i >= 0; i--) {
      let s = A[i][3];
      for (let j = i + 1; j < 3; j++) s -= A[i][j] * coef[j];
      coef[i] = s / A[i][i];
    }
    const [a, b, c] = coef;
    if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c)) return null;

    const my = sy / n;
    let ssTot = 0, ssRes = 0;
    for (let i = 0; i < n; i++) {
      const pred = a + b * xv[i] + c * xv[i] * xv[i];
      ssTot += (yv[i] - my) ** 2;
      ssRes += (yv[i] - pred) ** 2;
    }
    const rSquare = ssTot === 0 ? 0 : Math.max(0, Math.min(1, 1 - ssRes / ssTot));

    let optimalX: number | undefined;
    let optimalY: number | undefined;
    let optimalType: 'max' | 'min' | undefined;
    if (Math.abs(c) > 1e-10) {
      optimalX = -b / (2 * c);
      optimalY = a + b * optimalX + c * optimalX * optimalX;
      optimalType = c < 0 ? 'max' : 'min';
    }

    const bSign = b >= 0 ? '+' : '-';
    const cSign = c >= 0 ? '+' : '-';
    return {
      independentTrait: xTrait,
      dependentTrait: yTrait,
      a: Math.round(a * 10000) / 10000,
      b: Math.round(b * 10000) / 10000,
      c: Math.round(c * 10000) / 10000,
      rSquare: Math.round(rSquare * 10000) / 10000,
      equation: `ŷ = ${a.toFixed(4)} ${bSign} ${Math.abs(b).toFixed(4)}x ${cSign} ${Math.abs(c).toFixed(4)}x²`,
      optimalX: optimalX !== undefined ? Math.round(optimalX * 10000) / 10000 : undefined,
      optimalY: optimalY !== undefined ? Math.round(optimalY * 10000) / 10000 : undefined,
      optimalType,
    };
  }

  /**
   * برش اثرات متقابل (Simple Effects / Interaction Slice) — بخش ۸-۸ و ۱۱-۶
   * بررسی معنی‌داری اثر عامل B در هر سطح از عامل A (و برعکس در فاکتوریل)
   */
  static calculateInteractionSlices(
    data: DataRow[],
    trait: string,
    anovaResult: AnovaResult,
    cfg: ExperimentalConfig
  ): InteractionSlice[] {
    // یافتن خطای مناسب (در کرت‌های خردشده خطای ب و در فاکتوریل خطای آزمایشی)
    const errSources = anovaResult.sources.filter(
      s => s.source.includes('خطا') || s.source.toLowerCase().includes('error')
    );
    const errSrc = errSources[errSources.length - 1];
    if (!errSrc || errSrc.df <= 0 || errSrc.ms <= 0) return [];

    const isSplit = !!cfg.plots;
    const labelA = cfg.factors?.labelA || cfg.plots?.labelMain || 'A';
    const labelB = cfg.factors?.labelB || cfg.plots?.labelSub || 'B';

    const valid = data
      .map(d => ({
        a: d.factorA ?? d.mainPlot,
        b: d.factorB ?? d.subPlot,
        v: parseFloat(d.values[trait]),
      }))
      .filter(r => r.a != null && r.b != null && !isNaN(r.v));

    if (valid.length === 0) return [];

    const levelsA = [...new Set(valid.map(r => r.a!))].sort((x, y) => x - y);
    const levelsB = [...new Set(valid.map(r => r.b!))].sort((x, y) => x - y);
    const slices: InteractionSlice[] = [];

    // برش اثر B در هر سطح از A
    for (const aVal of levelsA) {
      const subset = valid.filter(r => r.a === aVal);
      if (subset.length < 2) continue;
      const byB: Record<number, number[]> = {};
      subset.forEach(r => { (byB[r.b!] ??= []).push(r.v); });
      const kB = Object.keys(byB).length;
      if (kB < 2) continue;
      const total = subset.reduce((acc, r) => acc + r.v, 0);
      const cfSub = (total * total) / subset.length;
      const ss = Math.max(
        0,
        Object.values(byB).reduce((acc, arr) => acc + (sum(arr) ** 2) / arr.length, 0) - cfSub
      );
      const df = kB - 1;
      const ms = ss / df;
      const fCalc = ms / errSrc.ms;
      const pValue = fPValue(fCalc, df, errSrc.df);
      slices.push({
        factorLevel: `اثر ${labelB} در سطح ${labelA} = ${aVal}`,
        df,
        ss: Math.round(ss * 1e4) / 1e4,
        ms: Math.round(ms * 1e4) / 1e4,
        fCalc: Math.round(fCalc * 1e4) / 1e4,
        pValue: Math.round(pValue * 1e4) / 1e4,
        significance: getSig(fCalc, df, errSrc.df),
      });
    }

    // برای فاکتوریل (با خطای واحد)، برش اثر A در هر سطح از B نیز محاسبه می‌شود
    if (!isSplit) {
      for (const bVal of levelsB) {
        const subset = valid.filter(r => r.b === bVal);
        if (subset.length < 2) continue;
        const byA: Record<number, number[]> = {};
        subset.forEach(r => { (byA[r.a!] ??= []).push(r.v); });
        const kA = Object.keys(byA).length;
        if (kA < 2) continue;
        const total = subset.reduce((acc, r) => acc + r.v, 0);
        const cfSub = (total * total) / subset.length;
        const ss = Math.max(
          0,
          Object.values(byA).reduce((acc, arr) => acc + (sum(arr) ** 2) / arr.length, 0) - cfSub
        );
        const df = kA - 1;
        const ms = ss / df;
        const fCalc = ms / errSrc.ms;
        const pValue = fPValue(fCalc, df, errSrc.df);
        slices.push({
          factorLevel: `اثر ${labelA} در سطح ${labelB} = ${bVal}`,
          df,
          ss: Math.round(ss * 1e4) / 1e4,
          ms: Math.round(ms * 1e4) / 1e4,
          fCalc: Math.round(fCalc * 1e4) / 1e4,
          pValue: Math.round(pValue * 1e4) / 1e4,
          significance: getSig(fCalc, df, errSrc.df),
        });
      }
    }

    return slices;
  }

  /**
   * اعتبارسنجی داده پیش از تحلیل.
   */
  static validate(data: DataRow[], designType: DesignType, cfg: ExperimentalConfig): string[] {
    const msgs: string[] = [];
    if (!data || data.length === 0) return ['داده‌ای برای تحلیل وجود ندارد.'];
    const t = cfg.treatments, r = cfg.replications;
    const a = cfg.factors?.factorA ?? cfg.plots?.mainPlots ?? 0;
    const b = cfg.factors?.factorB ?? cfg.plots?.subPlots ?? 0;
    const isFac = designType === DesignType.FACTORIAL || designType === DesignType.SPLIT_PLOT;
    const expected = designType === DesignType.LSD ? t * t : isFac ? a * b * r : t * r;

    if (data.length !== expected && designType !== DesignType.CRD) {
      msgs.push(`تعداد مشاهده (${data.length}) با ساختار طرح انتخابی (${expected}) هم‌خوان نیست.`);
    }

    const traits = (cfg.traits && cfg.traits.length) ? cfg.traits : Object.keys(data[0].values ?? {});
    const supportsSingleMissing =
      designType === DesignType.RCBD ||
      designType === DesignType.LSD ||
      designType === DesignType.SPLIT_PLOT;
    const missingByTrait = traits.map(tr => ({
      tr,
      count: data.filter(row => isNaN(parseFloat(row.values[tr]))).length,
    }));
    const excessMissing = missingByTrait.filter(x => x.count > (supportsSingleMissing ? 1 : 0));
    if (excessMissing.length > 0) {
      const badRows = data.filter(row => traits.some(tr => isNaN(parseFloat(row.values[tr]))));
      msgs.push(`${badRows.length} ردیف مقدار خالی یا غیرعددی دارد؛ همهٔ سلول‌های صفات باید عدد باشند${supportsSingleMissing ? ' (حداکثر ۱ دادهٔ گمشده در هر صفت با فرمول یتس/اندرسون مجاز است).' : '.'}`);
    }

    if (isFac) {
      const cells: Record<string, number> = {};
      data.forEach(d => { const key = `${d.factorA}_${d.factorB}`; cells[key] = (cells[key] ?? 0) + 1; });
      const off = Object.entries(cells).filter(([, c]) => c !== r).map(([k]) => k);
      if (Object.keys(cells).length !== a * b) msgs.push(`ترکیب فاکتورها کامل نیست (${Object.keys(cells).length} از ${a * b}).`);
      else if (off.length) msgs.push(`برخی ترکیب‌های فاکتور تعداد تکرار ${r} ندارند.`);
    } else if (designType === DesignType.LSD) {
      const rs = new Set(data.map(d => d.row));
      const cs = new Set(data.map(d => d.col));
      if (data.some(d => d.row == null || d.col == null)) msgs.push('در مربع لاتین ستون‌های «ردیف» و «ستون» الزامی است.');
      else if (rs.size !== t || cs.size !== t) msgs.push(`مربع لاتین باید ${t} ردیف و ${t} ستون داشته باشد (الان ${rs.size}×${cs.size}).`);
    } else {
      const counts: Record<string, number> = {};
      data.forEach(d => { counts[d.treatment] = (counts[d.treatment] ?? 0) + 1; });
      const off = Object.entries(counts).filter(([, c]) => c !== r);
      if (Object.keys(counts).length !== t && designType !== DesignType.CRD) msgs.push(`تعداد تیمارها (${Object.keys(counts).length}) با تنظیمات (${t}) نمی‌خواند.`);
      if (off.length && designType !== DesignType.CRD) msgs.push(`تیمارهای ${off.map(([k]) => k).join('، ')} تعداد تکرار برابر ${r} ندارند.`);
    }
    return msgs;
  }
}
