/**
 * sasOutputEngine.ts
 * موتور تولید خروجی کامل استاندارد SAS 9.4
 * شامل:
 *  - PROC GLM (Class Level Information, Overall ANOVA, Fit Stats, Type I SS, Type III SS,
 *              Tests of Hypotheses using Custom Error Term, HOVTEST=BARTLETT, SLICE, MEANS Grouping)
 *  - PROC UNIVARIATE (Moments, Basic Statistical Measures, Tests for Location, Shapiro-Wilk Normality, Quantiles)
 *  - PROC CORR (Simple Statistics, Pearson Correlation Matrix with Prob > |r| and N)
 *  - PROC REG (Analysis of Variance, Fit Statistics, Parameter Estimates with SE, t Value, Pr > |t|)
 * خروجی‌ها در دو قالب همزمان:
 *  ۱) SAS Listing (.lst) متنی با ستون‌بندی دقیق تک‌فاصله
 *  ۲) SAS 9.4 ODS HTMLBlue (HTML مستقل، قابل کپی در Word و چاپ PDF)
 */

import { fPValue, tPValue2Tail } from './distributions.js';
import { DesignType } from '../types/index.js';
import type {
  DataRow,
  ExperimentalConfig,
  AnovaResult,
  AnovaSource,
  PostHocResult,
  BartlettResult,
  TraitStats,
  CorrelationMatrix,
  RegressionResult,
  InteractionSlice,
  SasProcedureSections,
} from '../types/index.js';

export interface SasOutputInput {
  data: DataRow[];
  traits: string[];
  designType: DesignType;
  config: ExperimentalConfig;
  anovaResults: Record<string, AnovaResult>;
  postHocResults?: Record<string, PostHocResult>;
  bartlettResults?: Record<string, BartlettResult>;
  traitStats?: Record<string, TraitStats>;
  correlationMatrix?: CorrelationMatrix;
  regressionResults?: RegressionResult[];
  interactionSlices?: Record<string, InteractionSlice[]>;
}

export interface Sas94OutputPack {
  listingText: string;
  odsHtml: string;
  sections: SasProcedureSections;
}

// ── Helpers ──────────────────────────────────────────────────────────

function parseNumLocal(raw: string | number | undefined | null): number {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : NaN;
  if (raw == null) return NaN;
  const cleaned = String(raw)
    .trim()
    .replace(/[۰-۹]/g, ch => String(ch.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, ch => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[٫،]/g, '.')
    .replace(/\s+/g, '');
  if (!cleaned) return NaN;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

export function sanitizeSasIdent(name: string, fallback = 'Y'): string {
  const cleaned = String(name || '')
    .trim()
    .replace(/[^A-Za-z0-9_]/g, '_')
    .replace(/^_+/, '')
    .replace(/_+/g, '_');
  if (!cleaned) return fallback;
  return /^[0-9]/.test(cleaned) ? `V_${cleaned}` : cleaned;
}

function escHtml(s: string | number | undefined | null): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtNum(n: number | undefined | null, dec = 4): string {
  if (n == null || !Number.isFinite(n)) return '.';
  return n.toFixed(dec);
}

function fmtP(p: number | undefined | null): string {
  if (p == null || !Number.isFinite(p)) return '.';
  if (p < 0.0001) return '<.0001';
  return p.toFixed(4);
}

function padR(s: string, w: number): string {
  return s.length >= w ? s : s + ' '.repeat(w - s.length);
}

function padL(s: string, w: number): string {
  return s.length >= w ? s : ' '.repeat(w - s.length) + s;
}

function centerText(s: string, width = 78): string {
  if (s.length >= width) return s;
  const left = Math.floor((width - s.length) / 2);
  return ' '.repeat(left) + s;
}

function isErrorRow(source: string): boolean {
  return source.includes('خطا') || source.toLowerCase().includes('error');
}

function isTotalRow(source: string): boolean {
  return source.includes('کل') || source.toLowerCase().includes('total');
}

function mapSasEffectName(
  src: AnovaSource,
  designType: DesignType,
  isSub: boolean,
): string {
  const s = src.source;
  if (designType === DesignType.SPLIT_PLOT) {
    if (s.includes('تکرار') || s.includes('بلوک')) return 'block';
    if (s.includes('عامل اصلی')) return 'mainPlot';
    if (s.includes('خطای الف') || s.includes('Error a')) return 'block*mainPlot';
    if (s.includes('عامل فرعی')) return 'subPlot';
    if (s.includes('A×B') || s.includes('متقابل')) return 'mainPlot*subPlot';
    if (s.includes('خطای ب') || s.includes('Error b')) return 'Error';
  } else if (designType === DesignType.FACTORIAL) {
    if (s.includes('تکرار') || s.includes('بلوک')) return 'rep';
    if (s.includes('فاکتور A')) return 'factorA';
    if (s.includes('فاکتور B')) return 'factorB';
    if (s.includes('A×B') || s.includes('متقابل')) return 'factorA*factorB';
    if (isErrorRow(s)) return 'Error';
  } else if (designType === DesignType.LSD) {
    if (s.includes('ردیف')) return 'row';
    if (s.includes('ستون')) return 'col';
    if (s.includes('تیمار')) return 'trt';
    if (isSub && s.includes('خطای آزمایشی')) return 'row*col';
    if (isErrorRow(s)) return 'Error';
  } else if (designType === DesignType.RCBD) {
    if (s.includes('بلوک') || s.includes('تکرار')) return 'block';
    if (s.includes('تیمار')) return 'trt';
    if (isSub && s.includes('خطای آزمایشی')) return 'block*trt';
    if (isErrorRow(s)) return 'Error';
  } else {
    // CRD
    if (s.includes('تیمار')) return 'trt';
    if (isSub && s.includes('خطای آزمایشی')) return 'rep(trt)';
    if (isErrorRow(s)) return 'Error';
  }
  const ascii = s.replace(/[^A-Za-z0-9_*()\- ]/g, '').trim();
  return ascii || 'Effect';
}

interface ClassInfoRow {
  className: string;
  levels: number;
  values: string[];
}

function extractClassLevels(
  data: DataRow[],
  designType: DesignType,
  config: ExperimentalConfig,
  isSub: boolean,
): ClassInfoRow[] {
  const uniq = (arr: (string | number | undefined)[]) =>
    Array.from(new Set(arr.filter(v => v !== undefined && v !== null && String(v).trim() !== '').map(v => String(v).trim())))
      .sort((a, b) => {
        const na = Number(a), nb = Number(b);
        if (!isNaN(na) && !isNaN(nb)) return na - nb;
        return a.localeCompare(b);
      });

  const isFacCrd = designType === DesignType.FACTORIAL && config.factors?.baseDesign === 'CRD';
  const rows: ClassInfoRow[] = [];

  if (designType === DesignType.CRD) {
    const trts = uniq(data.map(d => d.treatment));
    if (isSub) {
      const reps = uniq(data.map(d => d.rep));
      const obs = uniq(data.map((d, i) => d.sample ?? ((i % Math.max(1, config.samplesPerUnit ?? 1)) + 1)));
      rows.push({ className: 'rep', levels: reps.length, values: reps });
      rows.push({ className: 'trt', levels: trts.length, values: trts });
      rows.push({ className: 'obs', levels: obs.length, values: obs });
    } else {
      rows.push({ className: 'trt', levels: trts.length, values: trts });
    }
  } else if (designType === DesignType.RCBD) {
    const blocks = uniq(data.map(d => d.rep));
    const trts = uniq(data.map(d => d.treatment));
    rows.push({ className: 'block', levels: blocks.length, values: blocks });
    rows.push({ className: 'trt', levels: trts.length, values: trts });
    if (isSub) {
      const obs = uniq(data.map((d, i) => d.sample ?? ((i % Math.max(1, config.samplesPerUnit ?? 1)) + 1)));
      rows.push({ className: 'obs', levels: obs.length, values: obs });
    }
  } else if (designType === DesignType.LSD) {
    const rVals = uniq(data.map(d => d.row ?? d.rep));
    const cVals = uniq(data.map(d => d.col ?? 1));
    const trts = uniq(data.map(d => d.treatment));
    rows.push({ className: 'row', levels: rVals.length, values: rVals });
    rows.push({ className: 'col', levels: cVals.length, values: cVals });
    rows.push({ className: 'trt', levels: trts.length, values: trts });
    if (isSub) {
      const obs = uniq(data.map((d, i) => d.sample ?? ((i % Math.max(1, config.samplesPerUnit ?? 1)) + 1)));
      rows.push({ className: 'obs', levels: obs.length, values: obs });
    }
  } else if (designType === DesignType.FACTORIAL) {
    if (!isFacCrd) {
      const reps = uniq(data.map(d => d.rep));
      rows.push({ className: 'rep', levels: reps.length, values: reps });
    }
    const fa = uniq(data.map(d => d.factorA ?? 1));
    const fb = uniq(data.map(d => d.factorB ?? 1));
    rows.push({ className: 'factorA', levels: fa.length, values: fa });
    rows.push({ className: 'factorB', levels: fb.length, values: fb });
  } else {
    // SPLIT_PLOT
    const blocks = uniq(data.map(d => d.rep));
    const mp = uniq(data.map(d => d.factorA ?? d.mainPlot ?? 1));
    const sp = uniq(data.map(d => d.factorB ?? d.subPlot ?? 1));
    rows.push({ className: 'block', levels: blocks.length, values: blocks });
    rows.push({ className: 'mainPlot', levels: mp.length, values: mp });
    rows.push({ className: 'subPlot', levels: sp.length, values: sp });
  }

  return rows;
}

function getMeansMethodMeta(method: PostHocResult['method']): {
  title: string;
  note: string;
  critLabel: string;
} {
  switch (method) {
    case 'DUNCAN':
      return {
        title: "Duncan's Multiple Range Test",
        note: 'NOTE: This test controls the Type I comparisonwise error rate, not the experimentwise error rate.',
        critLabel: 'Critical Range',
      };
    case 'TUKEY':
      return {
        title: "Tukey's Studentized Range (HSD) Test",
        note: 'NOTE: This test controls the Type I experimentwise error rate, but it generally has a higher Type II error rate than REGWQ.',
        critLabel: 'Minimum Significant Difference',
      };
    case 'LSD':
      return {
        title: 't Tests (LSD)',
        note: 'NOTE: This test controls the Type I comparisonwise error rate, not the experimentwise error rate.',
        critLabel: 'Least Significant Difference',
      };
    case 'SNK':
      return {
        title: 'Student-Newman-Keuls Test',
        note: 'NOTE: This test controls the Type I experimentwise error rate under the complete null hypothesis but not under partial null hypotheses.',
        critLabel: 'Critical Range',
      };
    case 'DUNNETT':
      return {
        title: "Dunnett's t Tests",
        note: 'NOTE: This test controls the Type I experimentwise error for comparisons of all treatments against a control.',
        critLabel: 'Minimum Significant Difference',
      };
  }
}

function computeQuantile(sorted: number[], p: number): number {
  if (sorted.length === 0) return NaN;
  if (sorted.length === 1) return sorted[0];
  // SAS Definition 5 (empirical distribution function with averaging)
  const np = sorted.length * p;
  const j = Math.floor(np);
  const g = np - j;
  if (j <= 0) return sorted[0];
  if (j >= sorted.length) return sorted[sorted.length - 1];
  if (Math.abs(g) < 1e-12) return (sorted[j - 1] + sorted[j]) / 2;
  return sorted[j];
}

function computeMode(vals: number[]): number | null {
  if (vals.length === 0) return null;
  const freq = new Map<number, number>();
  let maxFreq = 1;
  vals.forEach(v => {
    const c = (freq.get(v) ?? 0) + 1;
    freq.set(v, c);
    if (c > maxFreq) maxFreq = c;
  });
  if (maxFreq <= 1) return null;
  const modes = Array.from(freq.entries())
    .filter(([, c]) => c === maxFreq)
    .map(([v]) => v)
    .sort((a, b) => a - b);
  return modes[0];
}

interface RegDetailedStats {
  xTrait: string;
  yTrait: string;
  nRead: number;
  nUsed: number;
  ssModel: number;
  ssError: number;
  ssTotal: number;
  msModel: number;
  msError: number;
  dfModel: number;
  dfError: number;
  dfTotal: number;
  fValue: number;
  pValue: number;
  rootMse: number;
  depMean: number;
  coeffVar: number;
  rSquare: number;
  adjRSquare: number;
  intercept: number;
  seIntercept: number;
  tIntercept: number;
  pIntercept: number;
  slope: number;
  seSlope: number;
  tSlope: number;
  pSlope: number;
}

function computeDetailedRegression(
  data: DataRow[],
  xTrait: string,
  yTrait: string,
): RegDetailedStats | null {
  const xv: number[] = [];
  const yv: number[] = [];
  data.forEach(d => {
    const x = parseNumLocal(d.values[xTrait]);
    const y = parseNumLocal(d.values[yTrait]);
    if (!isNaN(x) && !isNaN(y)) {
      xv.push(x);
      yv.push(y);
    }
  });
  const n = xv.length;
  if (n < 3) return null;

  const mx = xv.reduce((a, b) => a + b, 0) / n;
  const my = yv.reduce((a, b) => a + b, 0) / n;
  let sxx = 0, syy = 0, sxy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xv[i] - mx;
    const dy = yv[i] - my;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  if (sxx <= 1e-15) return null;

  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  let ssError = 0;
  for (let i = 0; i < n; i++) {
    const resid = yv[i] - (intercept + slope * xv[i]);
    ssError += resid * resid;
  }
  const ssTotal = syy;
  const ssModel = Math.max(0, ssTotal - ssError);
  const dfModel = 1;
  const dfError = n - 2;
  const dfTotal = n - 1;
  const msModel = ssModel / dfModel;
  const msError = dfError > 0 ? ssError / dfError : 0;
  const fValue = msError > 1e-15 ? msModel / msError : 0;
  const pValue = msError > 1e-15 && dfError > 0 ? fPValue(fValue, dfModel, dfError) : (ssModel > 0 ? 0 : 1);
  const rootMse = Math.sqrt(Math.max(0, msError));
  const coeffVar = Math.abs(my) > 1e-12 ? (rootMse / Math.abs(my)) * 100 : 0;
  const rSquare = ssTotal > 1e-15 ? Math.max(0, Math.min(1, ssModel / ssTotal)) : 0;
  const adjRSquare = dfError > 0 && dfTotal > 0 ? 1 - (1 - rSquare) * (dfTotal / dfError) : rSquare;

  const seSlope = Math.sqrt(Math.max(0, msError / sxx));
  const seIntercept = Math.sqrt(Math.max(0, msError * (1 / n + (mx * mx) / sxx)));
  const tSlope = seSlope > 1e-15 ? slope / seSlope : 0;
  const tIntercept = seIntercept > 1e-15 ? intercept / seIntercept : 0;
  const pSlope = seSlope > 1e-15 && dfError > 0 ? tPValue2Tail(tSlope, dfError) : 1;
  const pIntercept = seIntercept > 1e-15 && dfError > 0 ? tPValue2Tail(tIntercept, dfError) : 1;

  return {
    xTrait,
    yTrait,
    nRead: data.length,
    nUsed: n,
    ssModel,
    ssError,
    ssTotal,
    msModel,
    msError,
    dfModel,
    dfError,
    dfTotal,
    fValue,
    pValue,
    rootMse,
    depMean: my,
    coeffVar,
    rSquare,
    adjRSquare,
    intercept,
    seIntercept,
    tIntercept,
    pIntercept,
    slope,
    seSlope,
    tSlope,
    pSlope,
  };
}

// ── Main Builder ─────────────────────────────────────────────────────

export function buildSas94OutputPack(input: SasOutputInput): Sas94OutputPack {
  const {
    data,
    traits,
    designType,
    config,
    anovaResults,
    postHocResults,
    bartlettResults,
    traitStats,
    correlationMatrix,
    regressionResults,
    interactionSlices,
  } = input;

  const activeTraits = traits.length > 0 ? traits : Object.keys(anovaResults);
  const firstAnova = activeTraits.length > 0 ? anovaResults[activeTraits[0]] : undefined;
  const isSub = !!firstAnova?.subsampling || (config.samplesPerUnit ?? 1) > 1;
  const classRows = extractClassLevels(data, designType, config, isSub);
  const headerTitle = config.researchTitle?.trim() || 'SmartAgri Analyze — SAS 9.4 Statistical Output';
  const generatedStamp = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';

  const htmlBlocks: string[] = [];
  const tocItems: { id: string; label: string }[] = [];

  // ═══════════════════════════════════════════════════════════════════
  // 1) PROC GLM + MEANS + HOVTEST=BARTLETT + SLICE
  // ═══════════════════════════════════════════════════════════════════
  const glmLines: string[] = [];
  glmLines.push(centerText('The SAS System'));
  glmLines.push(centerText('The GLM Procedure'));
  glmLines.push('');
  glmLines.push('                        Class Level Information');
  glmLines.push('');
  glmLines.push(`${padR('Class', 16)}${padL('Levels', 8)}    Values`);
  classRows.forEach(c => {
    const valStr = c.values.length > 12
      ? `${c.values.slice(0, 10).join(' ')} ... (${c.values.length} levels)`
      : c.values.join(' ');
    glmLines.push(`${padR(c.className, 16)}${padL(String(c.levels), 8)}    ${valStr}`);
  });
  glmLines.push('');

  tocItems.push({ id: 'proc-glm', label: 'PROC GLM (ANOVA & MEANS)' });

  let glmHtml = `
  <section id="proc-glm" class="sas-proc">
    <div class="sas-system-title">The SAS System</div>
    <div class="sas-proc-title">The GLM Procedure</div>
    <div class="sas-table-caption">Class Level Information</div>
    <table class="sas-table">
      <thead>
        <tr>
          <th class="l">Class</th>
          <th class="r">Levels</th>
          <th class="l">Values</th>
        </tr>
      </thead>
      <tbody>
        ${classRows.map(c => `
          <tr>
            <td class="l rowheader">${escHtml(c.className)}</td>
            <td class="r num">${c.levels}</td>
            <td class="l">${escHtml(c.values.join(' '))}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;

  activeTraits.forEach((trait, tIdx) => {
    const anova = anovaResults[trait];
    if (!anova) return;

    const safeTrait = sanitizeSasIdent(trait, `Trait_${tIdx + 1}`);
    const traitLabel = config.traitLabels?.[trait];
    const validCount = data.reduce((acc, d) => acc + (isNaN(parseNumLocal(d.values[trait])) ? 0 : 1), 0);
    const obsRead = data.length;
    const obsUsed = anova.missingPlot ? obsRead : validCount;

    const errRows = anova.sources.filter(s => isErrorRow(s.source));
    // Residual error in PROC GLM = Error b (Split-Plot) or Sampling Error (Subsampling) or Error
    const residErr = errRows.length > 0 ? errRows[errRows.length - 1] : undefined;
    // Custom higher-stratum error term (Error a in Split-Plot, Experimental Error in Subsampling)
    const customErr = errRows.length > 1 ? errRows[0] : undefined;
    const customErrSasName = customErr ? mapSasEffectName(customErr, designType, isSub) : undefined;

    const totSrc = anova.sources.find(s => isTotalRow(s.source));
    const modelDf = Math.max(1, (totSrc?.df ?? 0) - (residErr?.df ?? 0));
    const modelSs = Math.max(0, (totSrc?.ss ?? 0) - (residErr?.ss ?? 0));
    const modelMs = modelSs / modelDf;
    const modelF = residErr && residErr.ms > 0 ? modelMs / residErr.ms : 0;
    const modelP = residErr && residErr.df > 0 && modelF > 0 ? fPValue(modelF, modelDf, residErr.df) : 1;
    const rSq = totSrc && residErr && totSrc.ss > 0
      ? Math.max(0, Math.min(1, 1 - residErr.ss / totSrc.ss))
      : 0;
    const rootMse = residErr ? Math.sqrt(Math.max(0, residErr.ms)) : 0;
    const depMean = anova.grandMean ?? 0;
    const cvVal = anova.cv ?? (Math.abs(depMean) > 1e-12 ? (rootMse / Math.abs(depMean)) * 100 : 0);

    // ── Listing: Dependent Variable Header & Overall ANOVA ──
    if (tIdx > 0) {
      glmLines.push('');
      glmLines.push('-'.repeat(78));
      glmLines.push('');
    }
    glmLines.push(`Number of Observations Read    ${padL(String(obsRead), 6)}`);
    glmLines.push(`Number of Observations Used    ${padL(String(obsUsed), 6)}`);
    if (anova.missingPlot) {
      glmLines.push(`NOTE: Missing plot estimated via Yates/Anderson formula = ${fmtNum(anova.missingPlot.estimatedValue, 4)} (Error DF adjusted by -1).`);
    }
    glmLines.push('');
    glmLines.push(`Dependent Variable: ${safeTrait}${traitLabel && traitLabel !== trait ? `   (${traitLabel})` : ''}`);
    glmLines.push('');
    glmLines.push('                                      Sum of');
    glmLines.push('Source                      DF       Squares   Mean Square  F Value   Pr > F');
    glmLines.push('');
    // Preserve exact column spacing for backward compatibility (e.g. 'Error                        6')
    glmLines.push(
      `${padR('Model', 26)}${padL(String(modelDf), 4)}  ${padL(fmtNum(modelSs, 6), 12)}  ${padL(fmtNum(modelMs, 6), 12)}  ${padL(fmtNum(modelF, 2), 7)}  ${padL(fmtP(modelP), 7)}`,
    );
    glmLines.push(
      `${padR('Error', 26)}${padL(String(residErr?.df ?? 0), 4)}  ${padL(fmtNum(residErr?.ss ?? 0, 6), 12)}  ${padL(fmtNum(residErr?.ms ?? 0, 6), 12)}`,
    );
    glmLines.push(
      `${padR('Corrected Total', 26)}${padL(String(totSrc?.df ?? 0), 4)}  ${padL(fmtNum(totSrc?.ss ?? 0, 6), 12)}`,
    );
    glmLines.push('');
    glmLines.push(`      R-Square     Coeff Var      Root MSE    ${safeTrait} Mean`);
    glmLines.push(`      ${fmtNum(rSq, 6)}     ${padL(fmtNum(cvVal, 4), 9)}     ${padL(fmtNum(rootMse, 5), 9)}    ${padL(fmtNum(depMean, 5), 11)}`);
    glmLines.push('');

    // Model effects (all sources except Corrected Total and residual Error)
    const modelEffects = anova.sources.filter(s => !isTotalRow(s.source) && s !== residErr);

    // In SAS PROC GLM main Type I / Type III tables, F Value is against residual Error MS.
    const effectRowsMain = modelEffects.map(s => {
      const sasName = mapSasEffectName(s, designType, isSub);
      let fVal = s.fCalc;
      let pVal = s.pValue;
      if (customErr && residErr && residErr.ms > 0) {
        fVal = s.ms / residErr.ms;
        pVal = residErr.df > 0 && fVal > 0 ? fPValue(fVal, s.df, residErr.df) : 1;
      }
      return { sasName, df: s.df, ss: s.ss, ms: s.ms, fVal, pVal, orig: s };
    });

    // Type I SS
    glmLines.push('Source                      DF     Type I SS   Mean Square  F Value   Pr > F');
    glmLines.push('');
    effectRowsMain.forEach(r => {
      const fStr = r.fVal > 0 ? padL(fmtNum(r.fVal, 2), 8) : '       .';
      const pStr = r.fVal > 0 ? padL(fmtP(r.pVal), 9) : '        .';
      glmLines.push(`${padR(r.sasName, 26)}${padL(String(r.df), 4)}${padL(fmtNum(r.ss, 6), 14)}${padL(fmtNum(r.ms, 6), 13)}${fStr}${pStr}`);
    });
    glmLines.push('');

    // Type III SS
    glmLines.push('Source                      DF   Type III SS   Mean Square  F Value   Pr > F');
    glmLines.push('');
    effectRowsMain.forEach(r => {
      const fStr = r.fVal > 0 ? padL(fmtNum(r.fVal, 2), 8) : '       .';
      const pStr = r.fVal > 0 ? padL(fmtP(r.pVal), 9) : '        .';
      glmLines.push(`${padR(r.sasName, 26)}${padL(String(r.df), 4)}${padL(fmtNum(r.ss, 6), 14)}${padL(fmtNum(r.ms, 6), 13)}${fStr}${pStr}`);
    });

    // Custom Error Term Hypotheses (Split-Plot Error a, Subsampling Experimental Error)
    let customErrHtml = '';
    if (customErr && customErrSasName) {
      const testedEffects = modelEffects.filter(s => {
        if (s === customErr) return false;
        const n = mapSasEffectName(s, designType, isSub);
        if (designType === DesignType.SPLIT_PLOT) return n === 'block' || n === 'mainPlot';
        // Subsampling: all design effects before Experimental Error
        return n === 'trt' || n === 'block' || n === 'row' || n === 'col';
      });
      if (testedEffects.length > 0) {
        glmLines.push('');
        glmLines.push(`Tests of Hypotheses Using the Type III MS for ${customErrSasName} as an Error Term`);
        glmLines.push('');
        glmLines.push('Source                      DF   Type III SS   Mean Square  F Value   Pr > F');
        glmLines.push('');
        testedEffects.forEach(s => {
          const sasName = mapSasEffectName(s, designType, isSub);
          const fStr = s.fCalc > 0 ? padL(fmtNum(s.fCalc, 2), 8) : '       .';
          const pStr = s.fCalc > 0 ? padL(fmtP(s.pValue), 9) : '        .';
          glmLines.push(`${padR(sasName, 26)}${padL(String(s.df), 4)}${padL(fmtNum(s.ss, 6), 14)}${padL(fmtNum(s.ms, 6), 13)}${fStr}${pStr}`);
        });

        customErrHtml = `
          <div class="sas-table-caption">Tests of Hypotheses Using the Type III MS for ${escHtml(customErrSasName)} as an Error Term</div>
          <table class="sas-table">
            <thead>
              <tr>
                <th class="l">Source</th>
                <th class="r">DF</th>
                <th class="r">Type III SS</th>
                <th class="r">Mean Square</th>
                <th class="r">F Value</th>
                <th class="r">Pr &gt; F</th>
              </tr>
            </thead>
            <tbody>
              ${testedEffects.map(s => `
                <tr>
                  <td class="l rowheader">${escHtml(mapSasEffectName(s, designType, isSub))}</td>
                  <td class="r num">${s.df}</td>
                  <td class="r num">${fmtNum(s.ss, 6)}</td>
                  <td class="r num">${fmtNum(s.ms, 6)}</td>
                  <td class="r num">${s.fCalc > 0 ? fmtNum(s.fCalc, 2) : '.'}</td>
                  <td class="r num ${s.pValue < 0.05 ? 'sig' : ''}">${s.fCalc > 0 ? escHtml(fmtP(s.pValue)) : '.'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;
      }
    }

    // HTML for Dependent Variable ANOVA
    glmHtml += `
      <div class="sas-dep-header">Dependent Variable: <strong>${escHtml(safeTrait)}</strong>${traitLabel && traitLabel !== trait ? ` <span class="sas-fa-label">(${escHtml(traitLabel)})</span>` : ''}</div>
      <table class="sas-obs-table">
        <tr><td class="l">Number of Observations Read</td><td class="r num">${obsRead}</td></tr>
        <tr><td class="l">Number of Observations Used</td><td class="r num">${obsUsed}</td></tr>
      </table>
      ${anova.missingPlot ? `<div class="sas-note">NOTE: Missing plot estimated via Yates/Anderson formula = ${fmtNum(anova.missingPlot.estimatedValue, 4)} (Error DF adjusted by -1).</div>` : ''}

      <table class="sas-table">
        <thead>
          <tr>
            <th class="l">Source</th>
            <th class="r">DF</th>
            <th class="r">Sum of Squares</th>
            <th class="r">Mean Square</th>
            <th class="r">F Value</th>
            <th class="r">Pr &gt; F</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="l rowheader">Model</td>
            <td class="r num">${modelDf}</td>
            <td class="r num">${fmtNum(modelSs, 6)}</td>
            <td class="r num">${fmtNum(modelMs, 6)}</td>
            <td class="r num">${fmtNum(modelF, 2)}</td>
            <td class="r num ${modelP < 0.05 ? 'sig' : ''}">${escHtml(fmtP(modelP))}</td>
          </tr>
          <tr>
            <td class="l rowheader">Error</td>
            <td class="r num">${residErr?.df ?? 0}</td>
            <td class="r num">${fmtNum(residErr?.ss ?? 0, 6)}</td>
            <td class="r num">${fmtNum(residErr?.ms ?? 0, 6)}</td>
            <td class="r num"></td>
            <td class="r num"></td>
          </tr>
          <tr class="sas-total-row">
            <td class="l rowheader">Corrected Total</td>
            <td class="r num">${totSrc?.df ?? 0}</td>
            <td class="r num">${fmtNum(totSrc?.ss ?? 0, 6)}</td>
            <td class="r num"></td>
            <td class="r num"></td>
            <td class="r num"></td>
          </tr>
        </tbody>
      </table>

      <table class="sas-table sas-fit-table">
        <thead>
          <tr>
            <th class="r">R-Square</th>
            <th class="r">Coeff Var</th>
            <th class="r">Root MSE</th>
            <th class="r">${escHtml(safeTrait)} Mean</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="r num">${fmtNum(rSq, 6)}</td>
            <td class="r num">${fmtNum(cvVal, 4)}</td>
            <td class="r num">${fmtNum(rootMse, 5)}</td>
            <td class="r num">${fmtNum(depMean, 5)}</td>
          </tr>
        </tbody>
      </table>

      <table class="sas-table">
        <thead>
          <tr>
            <th class="l">Source</th>
            <th class="r">DF</th>
            <th class="r">Type I SS</th>
            <th class="r">Mean Square</th>
            <th class="r">F Value</th>
            <th class="r">Pr &gt; F</th>
          </tr>
        </thead>
        <tbody>
          ${effectRowsMain.map(r => `
            <tr>
              <td class="l rowheader">${escHtml(r.sasName)}</td>
              <td class="r num">${r.df}</td>
              <td class="r num">${fmtNum(r.ss, 6)}</td>
              <td class="r num">${fmtNum(r.ms, 6)}</td>
              <td class="r num">${r.fVal > 0 ? fmtNum(r.fVal, 2) : '.'}</td>
              <td class="r num ${r.pVal < 0.05 ? 'sig' : ''}">${r.fVal > 0 ? escHtml(fmtP(r.pVal)) : '.'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <table class="sas-table">
        <thead>
          <tr>
            <th class="l">Source</th>
            <th class="r">DF</th>
            <th class="r">Type III SS</th>
            <th class="r">Mean Square</th>
            <th class="r">F Value</th>
            <th class="r">Pr &gt; F</th>
          </tr>
        </thead>
        <tbody>
          ${effectRowsMain.map(r => `
            <tr>
              <td class="l rowheader">${escHtml(r.sasName)}</td>
              <td class="r num">${r.df}</td>
              <td class="r num">${fmtNum(r.ss, 6)}</td>
              <td class="r num">${fmtNum(r.ms, 6)}</td>
              <td class="r num">${r.fVal > 0 ? fmtNum(r.fVal, 2) : '.'}</td>
              <td class="r num ${r.pVal < 0.05 ? 'sig' : ''}">${r.fVal > 0 ? escHtml(fmtP(r.pVal)) : '.'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      ${customErrHtml}
    `;

    // ── Bartlett's HOVTEST ──
    const bart = bartlettResults?.[trait];
    if (bart) {
      glmLines.push('');
      glmLines.push(`Bartlett's Test for Homogeneity of ${safeTrait} Variance`);
      glmLines.push('Source                      DF    Chi-Square    Pr > ChiSq');
      glmLines.push(`${padR('trt', 26)}${padL(String(bart.df), 4)}${padL(fmtNum(bart.chiSquare, 4), 14)}${padL(fmtP(bart.pValue), 14)}`);
      glmLines.push(`NOTE: Pooled Variance (S2p) = ${fmtNum(bart.pooledVariance, 5)}, Correction Factor (C) = ${fmtNum(bart.correctionFactor, 4)} (${bart.isHomogeneous ? 'Homogeneous' : 'Heterogeneous'}).`);

      glmHtml += `
        <div class="sas-table-caption">Bartlett's Test for Homogeneity of ${escHtml(safeTrait)} Variance (HOVTEST=BARTLETT)</div>
        <table class="sas-table">
          <thead>
            <tr>
              <th class="l">Source</th>
              <th class="r">DF</th>
              <th class="r">Chi-Square</th>
              <th class="r">Pr &gt; ChiSq</th>
              <th class="r">Pooled Variance</th>
              <th class="c">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="l rowheader">trt</td>
              <td class="r num">${bart.df}</td>
              <td class="r num">${fmtNum(bart.chiSquare, 4)}</td>
              <td class="r num ${!bart.isHomogeneous ? 'sig' : ''}">${escHtml(fmtP(bart.pValue))}</td>
              <td class="r num">${fmtNum(bart.pooledVariance, 5)}</td>
              <td class="c">${bart.isHomogeneous ? 'Homogeneous (ns)' : `Heterogeneous (${escHtml(bart.significance)})`}</td>
            </tr>
          </tbody>
        </table>
      `;
    }

    // ── Interaction Slices (SLICE) ──
    const slices = interactionSlices?.[trait];
    if (slices && slices.length > 0) {
      glmLines.push('');
      glmLines.push(`Tests of Effect Slices for ${safeTrait} (SLICE)`);
      glmLines.push('Effect Slice                      DF    Sum of Squares    Mean Square   F Value    Pr > F');
      slices.forEach(sl => {
        glmLines.push(
          `${padR(sl.factorLevel.slice(0, 32), 34)}${padL(String(sl.df), 2)}${padL(fmtNum(sl.ss, 6), 18)}${padL(fmtNum(sl.ms, 6), 15)}${padL(fmtNum(sl.fCalc, 2), 10)}${padL(fmtP(sl.pValue), 10)}`,
        );
      });

      glmHtml += `
        <div class="sas-table-caption">Tests of Effect Slices for ${escHtml(safeTrait)} (LSMEANS / SLICE)</div>
        <table class="sas-table">
          <thead>
            <tr>
              <th class="l">Effect Slice</th>
              <th class="r">DF</th>
              <th class="r">Sum of Squares</th>
              <th class="r">Mean Square</th>
              <th class="r">F Value</th>
              <th class="r">Pr &gt; F</th>
            </tr>
          </thead>
          <tbody>
            ${slices.map(sl => `
              <tr>
                <td class="l rowheader">${escHtml(sl.factorLevel)}</td>
                <td class="r num">${sl.df}</td>
                <td class="r num">${fmtNum(sl.ss, 6)}</td>
                <td class="r num">${fmtNum(sl.ms, 6)}</td>
                <td class="r num">${fmtNum(sl.fCalc, 2)}</td>
                <td class="r num ${sl.pValue < 0.05 ? 'sig' : ''}">${escHtml(fmtP(sl.pValue))}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }

    // ── MEANS Comparison Procedure ──
    const ph = postHocResults?.[trait];
    if (ph && ph.groups.length > 0) {
      const meta = getMeansMethodMeta(ph.method);
      const groupVar =
        designType === DesignType.SPLIT_PLOT
          ? 'subPlot / treatment'
          : designType === DesignType.FACTORIAL
            ? 'factorA*factorB'
            : 'trt';

      glmLines.push('');
      glmLines.push(centerText(`${meta.title} for ${safeTrait}`));
      glmLines.push('');
      glmLines.push(meta.note);
      glmLines.push('');
      glmLines.push(`          Alpha                                    0.05`);
      glmLines.push(`          Error Degrees of Freedom               ${padL(String(ph.dfE), 6)}`);
      glmLines.push(`          Error Mean Square                   ${padL(fmtNum(ph.mse, 6), 10)}`);
      if (ph.criticalValue != null && Number.isFinite(ph.criticalValue) && ph.criticalValue > 0) {
        glmLines.push(`          ${padR(meta.critLabel, 36)}${padL(fmtNum(ph.criticalValue, 4), 10)}`);
      }

      // Duncan / SNK critical range table by span
      let lsrHtml = '';
      if (ph.lsrTable && Object.keys(ph.lsrTable).length > 0) {
        const spans = Object.keys(ph.lsrTable).map(Number).sort((a, b) => a - b);
        glmLines.push('');
        glmLines.push(`Number of Means  ${spans.map(k => padL(String(k), 10)).join('')}`);
        glmLines.push(`Critical Range   ${spans.map(k => padL(fmtNum(ph.lsrTable![k], 4), 10)).join('')}`);

        lsrHtml = `
          <table class="sas-table sas-compact">
            <thead>
              <tr>
                <th class="l">Number of Means</th>
                ${spans.map(k => `<th class="r">${k}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="l rowheader">Critical Range</td>
                ${spans.map(k => `<td class="r num">${fmtNum(ph.lsrTable![k], 4)}</td>`).join('')}
              </tr>
            </tbody>
          </table>
        `;
      }

      glmLines.push('');
      if (ph.method === 'DUNNETT') {
        glmLines.push(`Comparisons significant at the 0.05 level are indicated by ***.`);
        glmLines.push(`Control Group: ${ph.controlName || ph.groups[0]?.name || 'Control'}`);
        glmLines.push('');
        glmLines.push(`${padR('Comparison', 28)}${padL('Mean', 12)}${padL('Diff vs Ctrl', 14)}${padL('N', 6)}  Significance`);
        ph.groups.forEach(g => {
          const diffStr = g.diffWithControl != null ? fmtNum(g.diffWithControl, 4) : '0.0000';
          const sigMark = g.isDifferentFromControl ? '***' : (g.name === ph.controlName ? '(Control)' : '');
          glmLines.push(`${padR(g.name, 28)}${padL(fmtNum(g.mean, 4), 12)}${padL(diffStr, 14)}${padL(String(g.repCount ?? config.replications), 6)}  ${sigMark}`);
        });

        glmHtml += `
          <div class="sas-table-caption">${escHtml(meta.title)} for ${escHtml(safeTrait)}</div>
          <div class="sas-note">${escHtml(meta.note)}</div>
          <table class="sas-obs-table">
            <tr><td class="l">Alpha</td><td class="r num">0.05</td></tr>
            <tr><td class="l">Error Degrees of Freedom</td><td class="r num">${ph.dfE}</td></tr>
            <tr><td class="l">Error Mean Square</td><td class="r num">${fmtNum(ph.mse, 6)}</td></tr>
            ${ph.criticalValue ? `<tr><td class="l">${escHtml(meta.critLabel)}</td><td class="r num">${fmtNum(ph.criticalValue, 4)}</td></tr>` : ''}
          </table>
          <table class="sas-table">
            <thead>
              <tr>
                <th class="l">Treatment Comparison</th>
                <th class="r">Mean</th>
                <th class="r">Difference Between Means</th>
                <th class="r">N</th>
                <th class="c">Significance (0.05)</th>
              </tr>
            </thead>
            <tbody>
              ${ph.groups.map(g => `
                <tr>
                  <td class="l rowheader">${escHtml(g.name)}</td>
                  <td class="r num">${fmtNum(g.mean, 4)}</td>
                  <td class="r num">${g.diffWithControl != null ? fmtNum(g.diffWithControl, 4) : '0.0000'}</td>
                  <td class="r num">${g.repCount ?? config.replications}</td>
                  <td class="c ${g.isDifferentFromControl ? 'sig' : ''}">${g.isDifferentFromControl ? '***' : (g.name === ph.controlName ? 'Control' : 'ns')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;
      } else {
        glmLines.push('Means with the same letter are not significantly different.');
        glmLines.push('');
        glmLines.push(`${padR('Grouping', 14)}${padL('Mean', 12)}${padL('N', 8)}    ${groupVar}`);
        glmLines.push('');
        ph.groups.forEach(g => {
          const letters = g.letter.toUpperCase().split('').join(' ');
          glmLines.push(`${padR(letters, 14)}${padL(fmtNum(g.mean, 4), 12)}${padL(String(g.repCount ?? config.replications), 8)}    ${g.name}`);
        });

        glmHtml += `
          <div class="sas-table-caption">${escHtml(meta.title)} for ${escHtml(safeTrait)}</div>
          <div class="sas-note">${escHtml(meta.note)}</div>
          <table class="sas-obs-table">
            <tr><td class="l">Alpha</td><td class="r num">0.05</td></tr>
            <tr><td class="l">Error Degrees of Freedom</td><td class="r num">${ph.dfE}</td></tr>
            <tr><td class="l">Error Mean Square</td><td class="r num">${fmtNum(ph.mse, 6)}</td></tr>
            ${ph.criticalValue && !ph.lsrTable ? `<tr><td class="l">${escHtml(meta.critLabel)}</td><td class="r num">${fmtNum(ph.criticalValue, 4)}</td></tr>` : ''}
          </table>
          ${lsrHtml}
          <div class="sas-note">Means with the same letter are not significantly different.</div>
          <table class="sas-table">
            <thead>
              <tr>
                <th class="c">Grouping</th>
                <th class="r">Mean</th>
                <th class="r">N</th>
                <th class="l">${escHtml(groupVar)}</th>
              </tr>
            </thead>
            <tbody>
              ${ph.groups.map(g => `
                <tr>
                  <td class="c sas-group-letter">${escHtml(g.letter.toUpperCase().split('').join(' '))}</td>
                  <td class="r num">${fmtNum(g.mean, 4)}</td>
                  <td class="r num">${g.repCount ?? config.replications}</td>
                  <td class="l rowheader">${escHtml(g.name)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;
      }
    }
  });

  glmHtml += '</section>';
  htmlBlocks.push(glmHtml);
  const glmSectionText = glmLines.join('\n');

  // ═══════════════════════════════════════════════════════════════════
  // 2) PROC UNIVARIATE (Moments, Location, Normality, Quantiles)
  // ═══════════════════════════════════════════════════════════════════
  let univariateText: string | undefined;
  if (traitStats && Object.keys(traitStats).length > 0) {
    const uniLines: string[] = [];
    uniLines.push(centerText('The SAS System'));
    uniLines.push(centerText('The UNIVARIATE Procedure'));

    tocItems.push({ id: 'proc-univariate', label: 'PROC UNIVARIATE (Normality & Moments)' });
    let uniHtml = `
      <section id="proc-univariate" class="sas-proc">
        <div class="sas-system-title">The SAS System</div>
        <div class="sas-proc-title">The UNIVARIATE Procedure</div>
    `;

    activeTraits.forEach((trait, idx) => {
      const ts = traitStats[trait];
      if (!ts || ts.n === 0) return;

      const safeTrait = sanitizeSasIdent(trait, `Trait_${idx + 1}`);
      const vals = data.map(d => parseNumLocal(d.values[trait])).filter(v => !isNaN(v)).sort((a, b) => a - b);
      const n = ts.n;
      const sumObs = vals.reduce((a, b) => a + b, 0);
      const uncorrectedSS = vals.reduce((a, b) => a + b * b, 0);
      const correctedSS = vals.reduce((a, b) => a + (b - ts.mean) ** 2, 0);
      const seMean = n > 0 ? ts.stdDev / Math.sqrt(n) : 0;
      const q1 = computeQuantile(vals, 0.25);
      const median = computeQuantile(vals, 0.5);
      const q3 = computeQuantile(vals, 0.75);
      const modeVal = computeMode(vals);
      const rangeVal = ts.max - ts.min;
      const iqr = q3 - q1;
      const tLoc = seMean > 1e-15 ? ts.mean / seMean : 0;
      const pLoc = seMean > 1e-15 && n > 1 ? tPValue2Tail(tLoc, n - 1) : 1;

      uniLines.push('');
      uniLines.push(`Variable:  ${safeTrait}`);
      uniLines.push('');
      uniLines.push('                            Moments');
      uniLines.push(`N                       ${padL(String(n), 10)}    Sum Observations    ${padL(fmtNum(sumObs, 4), 12)}`);
      uniLines.push(`Mean                    ${padL(fmtNum(ts.mean, 5), 10)}    Std Deviation       ${padL(fmtNum(ts.stdDev, 5), 12)}`);
      uniLines.push(`Variance                ${padL(fmtNum(ts.variance, 5), 10)}    Skewness            ${padL(fmtNum(ts.skewness, 5), 12)}`);
      uniLines.push(`Kurtosis                ${padL(fmtNum(ts.kurtosis, 5), 10)}    Uncorrected SS      ${padL(fmtNum(uncorrectedSS, 4), 12)}`);
      uniLines.push(`Corrected SS            ${padL(fmtNum(correctedSS, 4), 10)}    Coeff Variation     ${padL(fmtNum(ts.cv, 4), 12)}`);
      uniLines.push(`Std Error Mean          ${padL(fmtNum(seMean, 5), 10)}`);
      uniLines.push('');
      uniLines.push('                   Basic Statistical Measures');
      uniLines.push(`  Location                              Variability`);
      uniLines.push(`  Mean     ${padL(fmtNum(ts.mean, 5), 12)}                 Std Deviation      ${padL(fmtNum(ts.stdDev, 5), 12)}`);
      uniLines.push(`  Median   ${padL(fmtNum(median, 5), 12)}                 Variance           ${padL(fmtNum(ts.variance, 5), 12)}`);
      uniLines.push(`  Mode     ${padL(modeVal != null ? fmtNum(modeVal, 5) : '.', 12)}                 Range              ${padL(fmtNum(rangeVal, 5), 12)}`);
      uniLines.push(`                                        Interquartile Range${padL(fmtNum(iqr, 5), 12)}`);
      uniLines.push('');
      uniLines.push('                   Tests for Location: Mu0=0');
      uniLines.push(`  Test           -Statistic-    -----p Value------`);
      uniLines.push(`  Student's t    t  ${padL(fmtNum(tLoc, 4), 8)}    Pr > |t|    ${padL(fmtP(pLoc), 7)}`);
      uniLines.push('');
      uniLines.push('                      Tests for Normality');
      uniLines.push(`  Test                  --Statistic---    -----p Value------`);
      uniLines.push(`  Shapiro-Wilk          W    ${padL(fmtNum(ts.swW, 6), 9)}    Pr < W      ${padL(fmtP(ts.swPValue), 7)}`);
      uniLines.push('');
      uniLines.push('                    Quantiles (Definition 5)');
      uniLines.push(`  Level                 Quantile`);
      uniLines.push(`  100% Max            ${padL(fmtNum(ts.max, 5), 12)}`);
      uniLines.push(`  75% Q3              ${padL(fmtNum(q3, 5), 12)}`);
      uniLines.push(`  50% Median          ${padL(fmtNum(median, 5), 12)}`);
      uniLines.push(`  25% Q1              ${padL(fmtNum(q1, 5), 12)}`);
      uniLines.push(`  0% Min              ${padL(fmtNum(ts.min, 5), 12)}`);

      uniHtml += `
        <div class="sas-dep-header">Variable: <strong>${escHtml(safeTrait)}</strong></div>
        <div class="sas-grid-2">
          <div>
            <div class="sas-table-caption">Moments</div>
            <table class="sas-table">
              <tbody>
                <tr><td class="l rowheader">N</td><td class="r num">${n}</td><td class="l rowheader">Sum Observations</td><td class="r num">${fmtNum(sumObs, 4)}</td></tr>
                <tr><td class="l rowheader">Mean</td><td class="r num">${fmtNum(ts.mean, 5)}</td><td class="l rowheader">Std Deviation</td><td class="r num">${fmtNum(ts.stdDev, 5)}</td></tr>
                <tr><td class="l rowheader">Variance</td><td class="r num">${fmtNum(ts.variance, 5)}</td><td class="l rowheader">Skewness</td><td class="r num">${fmtNum(ts.skewness, 5)}</td></tr>
                <tr><td class="l rowheader">Kurtosis</td><td class="r num">${fmtNum(ts.kurtosis, 5)}</td><td class="l rowheader">Uncorrected SS</td><td class="r num">${fmtNum(uncorrectedSS, 4)}</td></tr>
                <tr><td class="l rowheader">Corrected SS</td><td class="r num">${fmtNum(correctedSS, 4)}</td><td class="l rowheader">Coeff Variation</td><td class="r num">${fmtNum(ts.cv, 4)}</td></tr>
                <tr><td class="l rowheader">Std Error Mean</td><td class="r num">${fmtNum(seMean, 5)}</td><td class="l rowheader">Normal (α=0.05)?</td><td class="r">${ts.isNormal ? 'Yes (ns)' : 'No (*)'}</td></tr>
              </tbody>
            </table>
          </div>
          <div>
            <div class="sas-table-caption">Quantiles (Definition 5)</div>
            <table class="sas-table">
              <thead><tr><th class="l">Level</th><th class="r">Quantile</th></tr></thead>
              <tbody>
                <tr><td class="l rowheader">100% Max</td><td class="r num">${fmtNum(ts.max, 5)}</td></tr>
                <tr><td class="l rowheader">75% Q3</td><td class="r num">${fmtNum(q3, 5)}</td></tr>
                <tr><td class="l rowheader">50% Median</td><td class="r num">${fmtNum(median, 5)}</td></tr>
                <tr><td class="l rowheader">25% Q1</td><td class="r num">${fmtNum(q1, 5)}</td></tr>
                <tr><td class="l rowheader">0% Min</td><td class="r num">${fmtNum(ts.min, 5)}</td></tr>
              </tbody>
            </table>
          </div>
        </div>
        <div class="sas-grid-2">
          <div>
            <div class="sas-table-caption">Tests for Location: Mu0=0</div>
            <table class="sas-table">
              <thead><tr><th class="l">Test</th><th class="r">Statistic</th><th class="r">p Value</th></tr></thead>
              <tbody>
                <tr><td class="l rowheader">Student's t</td><td class="r num">t = ${fmtNum(tLoc, 4)}</td><td class="r num">Pr &gt; |t| ${escHtml(fmtP(pLoc))}</td></tr>
              </tbody>
            </table>
          </div>
          <div>
            <div class="sas-table-caption">Tests for Normality</div>
            <table class="sas-table">
              <thead><tr><th class="l">Test</th><th class="r">Statistic</th><th class="r">p Value</th></tr></thead>
              <tbody>
                <tr><td class="l rowheader">Shapiro-Wilk</td><td class="r num">W = ${fmtNum(ts.swW, 6)}</td><td class="r num ${!ts.isNormal ? 'sig' : ''}">Pr &lt; W ${escHtml(fmtP(ts.swPValue))}</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      `;
    });

    uniHtml += '</section>';
    htmlBlocks.push(uniHtml);
    univariateText = uniLines.join('\n');
  }

  // ═══════════════════════════════════════════════════════════════════
  // 3) PROC CORR (Simple Statistics + Pearson Correlation Matrix)
  // ═══════════════════════════════════════════════════════════════════
  let corrText: string | undefined;
  if (correlationMatrix && correlationMatrix.traits.length > 1) {
    const cTraits = correlationMatrix.traits;
    const safeMap = new Map(cTraits.map((t, i) => [t, sanitizeSasIdent(t, `Var_${i + 1}`)]));
    const corrLines: string[] = [];
    corrLines.push(centerText('The SAS System'));
    corrLines.push(centerText('The CORR Procedure'));
    corrLines.push('');
    corrLines.push(`${cTraits.length} Variables:  ${cTraits.map(t => safeMap.get(t)).join('  ')}`);
    corrLines.push('');
    corrLines.push('                            Simple Statistics');
    corrLines.push('Variable         N        Mean     Std Dev         Sum     Minimum     Maximum');

    const simpleRows = cTraits.map(t => {
      const vals = data.map(d => parseNumLocal(d.values[t])).filter(v => !isNaN(v));
      const n = vals.length;
      const sum = vals.reduce((a, b) => a + b, 0);
      const meanVal = n > 0 ? sum / n : 0;
      const sd = n > 1 ? Math.sqrt(vals.reduce((a, b) => a + (b - meanVal) ** 2, 0) / (n - 1)) : 0;
      const minVal = n > 0 ? Math.min(...vals) : 0;
      const maxVal = n > 0 ? Math.max(...vals) : 0;
      return { trait: t, safe: safeMap.get(t)!, n, mean: meanVal, sd, sum, min: minVal, max: maxVal };
    });

    simpleRows.forEach(r => {
      corrLines.push(
        `${padR(r.safe, 14)}${padL(String(r.n), 4)}${padL(fmtNum(r.mean, 5), 12)}${padL(fmtNum(r.sd, 5), 12)}${padL(fmtNum(r.sum, 4), 12)}${padL(fmtNum(r.min, 4), 12)}${padL(fmtNum(r.max, 4), 12)}`,
      );
    });

    corrLines.push('');
    corrLines.push('                     Pearson Correlation Coefficients');
    corrLines.push('                     Prob > |r| under H0: Rho=0');
    corrLines.push('                       Number of Observations');
    corrLines.push('');
    const colW = 13;
    corrLines.push(`${padR('', 16)}${cTraits.map(t => padL(safeMap.get(t)!.slice(0, colW - 1), colW)).join('')}`);
    corrLines.push('');

    // Pairwise N helper
    const pairCount = (t1: string, t2: string) =>
      data.reduce((acc, d) => {
        const v1 = parseNumLocal(d.values[t1]);
        const v2 = parseNumLocal(d.values[t2]);
        return acc + (!isNaN(v1) && !isNaN(v2) ? 1 : 0);
      }, 0);

    cTraits.forEach(t1 => {
      const rRow = cTraits.map(t2 => {
        const cell = correlationMatrix.matrix[t1]?.[t2];
        return padL(cell ? fmtNum(cell.r, 5) : '.', colW);
      }).join('');
      const pRow = cTraits.map(t2 => {
        if (t1 === t2) return padL('', colW);
        const cell = correlationMatrix.matrix[t1]?.[t2];
        return padL(cell ? fmtP(cell.pValue) : '.', colW);
      }).join('');
      const nRow = cTraits.map(t2 => padL(String(pairCount(t1, t2)), colW)).join('');

      corrLines.push(`${padR(safeMap.get(t1)!, 16)}${rRow}`);
      corrLines.push(`${padR('', 16)}${pRow}`);
      corrLines.push(`${padR('', 16)}${nRow}`);
      corrLines.push('');
    });

    tocItems.push({ id: 'proc-corr', label: 'PROC CORR (Pearson Correlation)' });
    const corrHtml = `
      <section id="proc-corr" class="sas-proc">
        <div class="sas-system-title">The SAS System</div>
        <div class="sas-proc-title">The CORR Procedure</div>
        <div class="sas-table-caption">Simple Statistics</div>
        <table class="sas-table">
          <thead>
            <tr>
              <th class="l">Variable</th>
              <th class="r">N</th>
              <th class="r">Mean</th>
              <th class="r">Std Dev</th>
              <th class="r">Sum</th>
              <th class="r">Minimum</th>
              <th class="r">Maximum</th>
            </tr>
          </thead>
          <tbody>
            ${simpleRows.map(r => `
              <tr>
                <td class="l rowheader">${escHtml(r.safe)}</td>
                <td class="r num">${r.n}</td>
                <td class="r num">${fmtNum(r.mean, 5)}</td>
                <td class="r num">${fmtNum(r.sd, 5)}</td>
                <td class="r num">${fmtNum(r.sum, 4)}</td>
                <td class="r num">${fmtNum(r.min, 4)}</td>
                <td class="r num">${fmtNum(r.max, 4)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="sas-table-caption">Pearson Correlation Coefficients<br/><span class="sas-subcaption">Prob &gt; |r| under H0: Rho=0 / Number of Observations</span></div>
        <table class="sas-table">
          <thead>
            <tr>
              <th class="l">Variable</th>
              ${cTraits.map(t => `<th class="r">${escHtml(safeMap.get(t)!)}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${cTraits.map(t1 => `
              <tr>
                <td class="l rowheader">${escHtml(safeMap.get(t1)!)}</td>
                ${cTraits.map(t2 => {
                  const cell = correlationMatrix.matrix[t1]?.[t2];
                  const nPair = pairCount(t1, t2);
                  if (t1 === t2) {
                    return `<td class="r num"><div>1.00000</div><div class="sas-corr-sub">&nbsp;</div><div class="sas-corr-n">${nPair}</div></td>`;
                  }
                  const sigClass = cell && cell.pValue < 0.05 ? 'sig' : '';
                  return `<td class="r num"><div>${cell ? fmtNum(cell.r, 5) : '.'}</div><div class="sas-corr-sub ${sigClass}">${cell ? escHtml(fmtP(cell.pValue)) : '.'}</div><div class="sas-corr-n">${nPair}</div></td>`;
                }).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </section>
    `;
    htmlBlocks.push(corrHtml);
    corrText = corrLines.join('\n');
  }

  // ═══════════════════════════════════════════════════════════════════
  // 4) PROC REG (Linear Regression ANOVA, Fit Stats, Parameter Estimates)
  // ═══════════════════════════════════════════════════════════════════
  let regText: string | undefined;
  const regPairs: { x: string; y: string }[] = [];
  if (regressionResults && regressionResults.length > 0) {
    regressionResults.forEach(rg => regPairs.push({ x: rg.independentTrait, y: rg.dependentTrait }));
  } else if (activeTraits.length > 1) {
    for (let i = 0; i < activeTraits.length; i++) {
      for (let j = i + 1; j < activeTraits.length; j++) {
        regPairs.push({ x: activeTraits[i], y: activeTraits[j] });
      }
    }
  }

  const detailedRegs = regPairs
    .map(p => computeDetailedRegression(data, p.x, p.y))
    .filter((r): r is RegDetailedStats => r !== null);

  if (detailedRegs.length > 0) {
    const regLines: string[] = [];
    regLines.push(centerText('The SAS System'));
    regLines.push(centerText('The REG Procedure'));

    tocItems.push({ id: 'proc-reg', label: 'PROC REG (Linear Regression)' });
    let regHtml = `
      <section id="proc-reg" class="sas-proc">
        <div class="sas-system-title">The SAS System</div>
        <div class="sas-proc-title">The REG Procedure</div>
    `;

    detailedRegs.forEach((rg, idx) => {
      const safeX = sanitizeSasIdent(rg.xTrait, 'X');
      const safeY = sanitizeSasIdent(rg.yTrait, 'Y');
      const modelName = `MODEL${idx + 1}`;

      regLines.push('');
      regLines.push(`Model: ${modelName}`);
      regLines.push(`Dependent Variable: ${safeY}`);
      regLines.push('');
      regLines.push(`Number of Observations Read    ${padL(String(rg.nRead), 6)}`);
      regLines.push(`Number of Observations Used    ${padL(String(rg.nUsed), 6)}`);
      regLines.push('');
      regLines.push('                          Analysis of Variance');
      regLines.push('');
      regLines.push('                                      Sum of           Mean');
      regLines.push('Source                      DF       Squares         Square    F Value    Pr > F');
      regLines.push(`${padR('Model', 26)}${padL(String(rg.dfModel), 4)}${padL(fmtNum(rg.ssModel, 5), 14)}${padL(fmtNum(rg.msModel, 5), 15)}${padL(fmtNum(rg.fValue, 2), 11)}${padL(fmtP(rg.pValue), 10)}`);
      regLines.push(`${padR('Error', 26)}${padL(String(rg.dfError), 4)}${padL(fmtNum(rg.ssError, 5), 14)}${padL(fmtNum(rg.msError, 5), 15)}`);
      regLines.push(`${padR('Corrected Total', 26)}${padL(String(rg.dfTotal), 4)}${padL(fmtNum(rg.ssTotal, 5), 14)}`);
      regLines.push('');
      regLines.push(`        Root MSE            ${padL(fmtNum(rg.rootMse, 5), 10)}     R-Square     ${padL(fmtNum(rg.rSquare, 4), 8)}`);
      regLines.push(`        Dependent Mean      ${padL(fmtNum(rg.depMean, 5), 10)}     Adj R-Sq     ${padL(fmtNum(rg.adjRSquare, 4), 8)}`);
      regLines.push(`        Coeff Var           ${padL(fmtNum(rg.coeffVar, 5), 10)}`);
      regLines.push('');
      regLines.push('                          Parameter Estimates');
      regLines.push('');
      regLines.push('                                Parameter       Standard');
      regLines.push('Variable                DF       Estimate          Error    t Value    Pr > |t|');
      regLines.push(`${padR('Intercept', 22)}${padL('1', 4)}${padL(fmtNum(rg.intercept, 5), 15)}${padL(fmtNum(rg.seIntercept, 5), 15)}${padL(fmtNum(rg.tIntercept, 2), 11)}${padL(fmtP(rg.pIntercept), 12)}`);
      regLines.push(`${padR(safeX, 22)}${padL('1', 4)}${padL(fmtNum(rg.slope, 5), 15)}${padL(fmtNum(rg.seSlope, 5), 15)}${padL(fmtNum(rg.tSlope, 2), 11)}${padL(fmtP(rg.pSlope), 12)}`);

      regHtml += `
        <div class="sas-dep-header">Model: <strong>${modelName}</strong> &mdash; Dependent Variable: <strong>${escHtml(safeY)}</strong> (Predictor: ${escHtml(safeX)})</div>
        <table class="sas-obs-table">
          <tr><td class="l">Number of Observations Read</td><td class="r num">${rg.nRead}</td></tr>
          <tr><td class="l">Number of Observations Used</td><td class="r num">${rg.nUsed}</td></tr>
        </table>
        <div class="sas-table-caption">Analysis of Variance</div>
        <table class="sas-table">
          <thead>
            <tr>
              <th class="l">Source</th>
              <th class="r">DF</th>
              <th class="r">Sum of Squares</th>
              <th class="r">Mean Square</th>
              <th class="r">F Value</th>
              <th class="r">Pr &gt; F</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="l rowheader">Model</td>
              <td class="r num">${rg.dfModel}</td>
              <td class="r num">${fmtNum(rg.ssModel, 5)}</td>
              <td class="r num">${fmtNum(rg.msModel, 5)}</td>
              <td class="r num">${fmtNum(rg.fValue, 2)}</td>
              <td class="r num ${rg.pValue < 0.05 ? 'sig' : ''}">${escHtml(fmtP(rg.pValue))}</td>
            </tr>
            <tr>
              <td class="l rowheader">Error</td>
              <td class="r num">${rg.dfError}</td>
              <td class="r num">${fmtNum(rg.ssError, 5)}</td>
              <td class="r num">${fmtNum(rg.msError, 5)}</td>
              <td class="r num"></td>
              <td class="r num"></td>
            </tr>
            <tr class="sas-total-row">
              <td class="l rowheader">Corrected Total</td>
              <td class="r num">${rg.dfTotal}</td>
              <td class="r num">${fmtNum(rg.ssTotal, 5)}</td>
              <td class="r num"></td>
              <td class="r num"></td>
              <td class="r num"></td>
            </tr>
          </tbody>
        </table>
        <table class="sas-table sas-fit-table">
          <tbody>
            <tr>
              <td class="l rowheader">Root MSE</td><td class="r num">${fmtNum(rg.rootMse, 5)}</td>
              <td class="l rowheader">R-Square</td><td class="r num">${fmtNum(rg.rSquare, 4)}</td>
            </tr>
            <tr>
              <td class="l rowheader">Dependent Mean</td><td class="r num">${fmtNum(rg.depMean, 5)}</td>
              <td class="l rowheader">Adj R-Sq</td><td class="r num">${fmtNum(rg.adjRSquare, 4)}</td>
            </tr>
            <tr>
              <td class="l rowheader">Coeff Var</td><td class="r num">${fmtNum(rg.coeffVar, 5)}</td>
              <td class="l rowheader">Equation</td><td class="r num">ŷ = ${fmtNum(rg.intercept, 4)} ${rg.slope >= 0 ? '+' : '-'} ${fmtNum(Math.abs(rg.slope), 4)}·${escHtml(safeX)}</td>
            </tr>
          </tbody>
        </table>
        <div class="sas-table-caption">Parameter Estimates</div>
        <table class="sas-table">
          <thead>
            <tr>
              <th class="l">Variable</th>
              <th class="r">DF</th>
              <th class="r">Parameter Estimate</th>
              <th class="r">Standard Error</th>
              <th class="r">t Value</th>
              <th class="r">Pr &gt; |t|</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="l rowheader">Intercept</td>
              <td class="r num">1</td>
              <td class="r num">${fmtNum(rg.intercept, 5)}</td>
              <td class="r num">${fmtNum(rg.seIntercept, 5)}</td>
              <td class="r num">${fmtNum(rg.tIntercept, 2)}</td>
              <td class="r num ${rg.pIntercept < 0.05 ? 'sig' : ''}">${escHtml(fmtP(rg.pIntercept))}</td>
            </tr>
            <tr>
              <td class="l rowheader">${escHtml(safeX)}</td>
              <td class="r num">1</td>
              <td class="r num">${fmtNum(rg.slope, 5)}</td>
              <td class="r num">${fmtNum(rg.seSlope, 5)}</td>
              <td class="r num">${fmtNum(rg.tSlope, 2)}</td>
              <td class="r num ${rg.pSlope < 0.05 ? 'sig' : ''}">${escHtml(fmtP(rg.pSlope))}</td>
            </tr>
          </tbody>
        </table>
      `;
    });

    regHtml += '</section>';
    htmlBlocks.push(regHtml);
    regText = regLines.join('\n');
  }

  // ── Assemble Full .lst Listing Text ──
  const allListingParts: string[] = [glmSectionText];
  if (univariateText) allListingParts.push('\n' + '='.repeat(78) + '\n\n' + univariateText);
  if (corrText) allListingParts.push('\n' + '='.repeat(78) + '\n\n' + corrText);
  if (regText) allListingParts.push('\n' + '='.repeat(78) + '\n\n' + regText);
  const listingText = allListingParts.join('\n');

  // ── Assemble Standalone SAS 9.4 ODS HTMLBlue Document ──
  const odsHtml = `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>SAS 9.4 Output — ${escHtml(headerTitle)}</title>
<style>
  /* Authentic SAS 9.4 ODS HTMLBlue Theme */
  :root {
    --sas-navy: #112277;
    --sas-hdr-bg: #EDF2F9;
    --sas-border: #B0B7BB;
    --sas-grid: #D5DCE4;
    --sas-bg: #FFFFFF;
    --sas-text: #1A1F2B;
    --sas-muted: #4A5568;
    --sas-sig: #0F5132;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 20px 24px 40px;
    background: var(--sas-bg);
    color: var(--sas-text);
    font-family: Arial, Helvetica, "Liberation Sans", sans-serif;
    font-size: 13px;
    line-height: 1.45;
  }
  .sas-banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 14px;
    margin-bottom: 18px;
    background: #F4F7FB;
    border: 1px solid var(--sas-border);
    border-left: 4px solid var(--sas-navy);
    border-radius: 4px;
  }
  .sas-banner-title { font-weight: 700; color: var(--sas-navy); font-size: 13px; }
  .sas-banner-meta { color: var(--sas-muted); font-size: 11px; }
  .sas-toc {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 20px;
  }
  .sas-toc a {
    text-decoration: none;
    color: var(--sas-navy);
    background: var(--sas-hdr-bg);
    border: 1px solid var(--sas-border);
    padding: 4px 10px;
    border-radius: 3px;
    font-size: 11.5px;
    font-weight: 700;
  }
  .sas-toc a:hover { background: #DCE6F5; }
  .sas-proc {
    margin-bottom: 32px;
    padding-bottom: 22px;
    border-bottom: 2px solid #E2E8F0;
  }
  .sas-proc:last-child { border-bottom: none; }
  .sas-system-title {
    text-align: center;
    font-size: 16px;
    font-weight: 700;
    color: var(--sas-navy);
    margin: 4px 0 2px;
  }
  .sas-proc-title {
    text-align: center;
    font-size: 14px;
    font-weight: 700;
    color: var(--sas-navy);
    margin: 0 0 14px;
  }
  .sas-dep-header {
    margin: 18px 0 8px;
    padding: 6px 10px;
    background: #F8FAFC;
    border-top: 1px solid var(--sas-border);
    border-bottom: 1px solid var(--sas-border);
    color: var(--sas-navy);
    font-size: 13px;
  }
  .sas-fa-label { color: var(--sas-muted); font-size: 12px; font-weight: 400; }
  .sas-table-caption {
    text-align: center;
    font-weight: 700;
    color: var(--sas-navy);
    margin: 14px 0 6px;
    font-size: 12.5px;
  }
  .sas-subcaption { font-weight: 400; font-size: 11px; color: var(--sas-muted); }
  .sas-note {
    margin: 6px auto 10px;
    max-width: 780px;
    font-size: 11.5px;
    color: #334155;
    text-align: center;
    font-style: italic;
  }
  table.sas-table, table.sas-obs-table {
    border-collapse: collapse;
    margin: 6px auto 14px;
    border: 1px solid var(--sas-border);
    background: #FFFFFF;
    max-width: 100%;
  }
  table.sas-table { min-width: min(560px, 100%); }
  table.sas-obs-table { min-width: 300px; }
  table.sas-table th {
    background: var(--sas-hdr-bg);
    color: var(--sas-navy);
    font-weight: 700;
    padding: 5px 10px;
    border: 1px solid var(--sas-border);
    font-size: 12px;
    white-space: nowrap;
  }
  table.sas-table td, table.sas-obs-table td {
    padding: 4px 10px;
    border: 1px solid var(--sas-grid);
    font-size: 12px;
  }
  table.sas-table td.rowheader {
    background: #F7FAFD;
    color: var(--sas-navy);
    font-weight: 700;
  }
  table.sas-table tr.sas-total-row td {
    border-top: 2px solid var(--sas-border);
    font-weight: 700;
  }
  .l { text-align: left; }
  .r { text-align: right; }
  .c { text-align: center; }
  .num { font-family: "Courier New", Courier, monospace; font-size: 12px; white-space: nowrap; }
  .sig { color: var(--sas-sig); font-weight: 700; }
  .sas-group-letter {
    font-family: "Courier New", Courier, monospace;
    font-weight: 700;
    color: var(--sas-navy);
    letter-spacing: 1px;
  }
  .sas-corr-sub { font-size: 11px; color: #334155; }
  .sas-corr-n { font-size: 10.5px; color: #64748B; }
  .sas-grid-2 {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 14px;
    align-items: start;
    max-width: 920px;
    margin: 0 auto 8px;
  }
  .sas-grid-2 table.sas-table { width: 100%; min-width: 0; }
  @media print {
    body { padding: 8px; font-size: 11px; }
    .sas-toc, .no-print { display: none !important; }
    .sas-proc { page-break-inside: avoid; }
    table.sas-table { page-break-inside: avoid; }
  }
</style>
</head>
<body>
  <div class="sas-banner">
    <div class="sas-banner-title">SAS 9.4 Statistical Output (ODS HTMLBlue) &mdash; ${escHtml(headerTitle)}</div>
    <div class="sas-banner-meta">Design: ${escHtml(designType)}${isSub ? ' (Subsampling)' : ''} | Traits: ${activeTraits.length} | Generated: ${escHtml(generatedStamp)}</div>
  </div>
  <nav class="sas-toc no-print">
    ${tocItems.map(item => `<a href="#${item.id}">${escHtml(item.label)}</a>`).join('')}
  </nav>
  ${htmlBlocks.join('\n')}
</body>
</html>`;

  return {
    listingText,
    odsHtml,
    sections: {
      glm: glmSectionText,
      univariate: univariateText,
      corr: corrText,
      reg: regText,
    },
  };
}
