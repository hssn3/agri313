/**
 * types/index.ts — تایپ‌های جامع سامانه تحلیل آماری SmartAgri نسخه ۲
 */

export enum DesignType {
  CRD = 'CRD',
  RCBD = 'RCBD',
  LSD = 'LSD',
  FACTORIAL = 'FACTORIAL',
  SPLIT_PLOT = 'SPLIT_PLOT',
}

export type ComparisonMethod = 'DUNCAN' | 'TUKEY' | 'LSD' | 'DUNNETT' | 'SNK';

export interface DesignInfo {
  id: DesignType;
  title: string;
  englishTitle: string;
  abbreviation: string;
  description: string;
  icon: string;
  color: string;
  bookChapter?: string;
  bookPages?: string;
  bookPage?: number;
}

export interface ExperimentalConfig {
  treatments: number;
  replications: number;
  samplesPerUnit?: number;     // تعداد نمونه فرعی در هر واحد آزمایشی (s >= 2 برای تجزیه چندمشاهده‌ای)
  traits: string[];
  traitLabels?: Record<string, string>; // نام فارسی صفات
  factors?: { factorA: number; factorB: number; labelA?: string; labelB?: string; baseDesign?: 'RCBD' | 'CRD' };
  plots?: { mainPlots: number; subPlots: number; labelMain?: string; labelSub?: string };
  researchTitle?: string;
  researcherName?: string;
  location?: string;
  year?: string;
  bookReference?: string;
}

export interface DataRow {
  id: string;
  rep: number;
  treatment: string;
  values: Record<string, string>;
  sample?: number;             // شماره نمونه فرعی (k = 1..s) در طرح‌های چندمشاهده‌ای
  subPlot?: number;
  mainPlot?: number;
  factorA?: number;
  factorB?: number;
  row?: number;
  col?: number;
}

export interface TraitStats {
  traitName: string;
  n: number;
  mean: number;
  variance: number;
  stdDev: number;
  cv: number;
  skewness: number;
  kurtosis: number;
  min: number;
  max: number;
  swW: number;
  swPValue: number;
  isNormal: boolean;
  normalityBasis?: 'raw' | 'residuals';
  normalityNote?: string;
}

export interface AnovaSource {
  source: string;
  df: number;
  ss: number;
  ms: number;
  fCalc: number;
  fTab05: number;
  fTab01: number;
  significance: 'ns' | '*' | '**';
  pValue: number;
  ems?: string;
}

export interface FormulaVariable {
  symbol: string;   // نماد ریاضی (قابل رندر با MathFormula مثل CF, G, r, MS_E)
  fa: string;       // نام و معنی فارسی
  en: string;       // معادل انگلیسی کامل
  note?: string;    // توضیح کوتاه کمکی (در صورت نیاز)
}

export interface MissingPlotEstimation {
  rowId?: string;
  treatment: string;
  rep?: number;
  row?: number;
  col?: number;
  estimatedValue: number;
  formula: string;
  formulaTex?: string;
  variables?: FormulaVariable[];
  note: string;
  bookNote?: string;
  bookPage?: number;
}

export interface NumericalFormulaStep {
  label: string;
  symbol: string;
  formulaTex: string;
  calculationStr: string;
  resultValue: number | string;
  variables?: FormulaVariable[];
  note?: string;
  bookNote?: string;
  bookPage?: number;
}

/** خطاهای استاندارد چهارگانه مقایسه میانگین در طرح کرت‌های خردشده */
export interface SplitPlotSE {
  label: string;
  formula: string;
  formulaTex?: string;
  variables?: FormulaVariable[];
  seDiff: number;
  lsd05: number;
  dfLabel: string;
}

/** اطلاعات تکمیلی تجزیه چندمشاهده‌ای / نمونه‌برداری درون واحد آزمایشی (بخش ۳-۹ و ۴-۷ کتاب) */
export interface SubsamplingInfo {
  samplesPerUnit: number;       // تعداد نمونه فرعی در هر واحد آزمایشی (s)
  experimentalUnits: number;    // تعداد کل واحدهای آزمایشی (rt یا Σr_i)
  ssEU: number;                 // مجموع مربعات بین واحدهای آزمایشی (SS_EU)
  dfEU: number;                 // درجه آزادی واحدهای آزمایشی (rt - 1)
  msExperimentalError: number;  // میانگین مربعات خطای آزمایشی (MS_E)
  msSamplingError: number;      // میانگین مربعات خطای نمونه‌برداری (MS_ES)
  fExperimentalError: number;   // آماره F = MS_E / MS_ES جهت بررسی کفایت نمونه‌برداری
  seMean: number;               // خطای معیار میانگین تیمار √(MS_E / rs)
  seDiff: number;               // خطای معیار تفاضل دو میانگین √(2·MS_E / rs)
}

/** نتیجه آزمون همگنی واریانس بارتلت (Bartlett's Test — جدول ۲ کای‌دو، بخش ۳ و ۶ کتاب) */
export interface BartlettGroupVariance {
  name: string;
  n: number;
  df: number;
  mean: number;
  variance: number;
}

export interface BartlettResult {
  traitName: string;
  chiSquare: number;
  df: number;
  chiTab05: number;
  chiTab01: number;
  pValue: number;
  correctionFactor: number;
  pooledVariance: number;
  isHomogeneous: boolean;
  significance: 'ns' | '*' | '**';
  basis: 'within-treatment' | 'block-adjusted' | 'unit-means' | 'direct-variances' | 'residuals' | 'residuals-approx';
  groups: BartlettGroupVariance[];
  note: string;
  hasZeroVariance?: boolean;
}

export interface AnovaResult {
  traitName: string;
  sources: AnovaSource[];
  cf?: number;                 // فاکتور تصحیح (Correction Factor)
  grandTotal?: number;         // مجموع کل مشاهدات G
  grandMean?: number;          // میانگین کل مشاهدات
  cv?: number;                 // ضریب تغییرات آزمایشی CV%
  cvA?: number;                // ضریب تغییرات خطای الف (کرت اصلی)
  cvB?: number;                // ضریب تغییرات خطای ب (کرت فرعی)
  relativeEfficiency?: number;     // سودمندی/کارآیی نسبی RE%
  relativeEfficiencyCol?: number;  // سودمندی نسبی مربع لاتین نسبت به بلوک ستونی
  relativeEfficiencyCrd?: number;  // سودمندی نسبی مربع لاتین نسبت به CRD
  splitPlotSE?: SplitPlotSE[];     // چهار خطای استاندارد مقایسه میانگین در کرت‌های خردشده
  splitPlotErrorNote?: string;     // هشدار علمی در صورت بزرگ‌تر بودن MS_Eb از MS_Ea (بخش ۱۱-۵، ص ۳۱۷)
  subsampling?: SubsamplingInfo;   // خلاصه تجزیه چندمشاهده‌ای (در صورت s > 1)
  missingPlot?: MissingPlotEstimation;
  bookCitation?: string;
  bookPage?: number;
  formulaSteps?: NumericalFormulaStep[];
}

export interface MeanGroup {
  name: string;
  mean: number;
  letter: string;
  repCount?: number;
  diffWithControl?: number;
  isDifferentFromControl?: boolean;
}

export interface PostHocResult {
  traitName: string;
  method: ComparisonMethod;
  groups: MeanGroup[];
  isSignificant: boolean;
  mse: number;
  dfE: number;
  criticalValue?: number;
  lsrTable?: Record<number, number>; // مقادیر بحرانی دانکن (LSR) در دامنه‌های مختلف
  controlName?: string;
  /** هشدارها و توضیحات روش‌شناختی (مثلاً تقریبی‌بودن Dunnett در تکرار نامساوی یا قطع شدن گروه‌بندی حروف) */
  notes?: string[];
}

export interface OrthogonalContrast {
  name: string;
  coefficients: number[];
  ss: number;
  df: number;
  ms: number;
  fCalc: number;
  pValue: number;
  significance: 'ns' | '*' | '**';
}

export interface CorrelationMatrix {
  traits: string[];
  matrix: Record<string, Record<string, { r: number; significance: 'ns' | '*' | '**'; pValue: number }>>;
}

export interface RegressionResult {
  independentTrait: string;
  dependentTrait: string;
  slope: number;
  intercept: number;
  rSquare: number;
  equation: string;
}

export interface PolynomialResponseResult {
  independentTrait: string;
  dependentTrait: string;
  a: number;
  b: number;
  c: number;
  rSquare: number;
  equation: string;
  optimalX?: number;
  optimalY?: number;
  optimalType?: 'max' | 'min';
}

export interface SasProcedureSections {
  glm: string;
  univariate?: string;
  corr?: string;
  reg?: string;
}

export interface SoftwareCodePack {
  sasCode: string;
  sasCodeClean?: string;
  sasOutput: string;
  sasOdsHtml?: string;
  sasSections?: SasProcedureSections;
  rCode: string;
  spssCode: string;
  mstatCode: string;
  bookCitation: string;
  bookPage?: number;
}

export interface InteractionSlice {
  factorLevel: string;
  fCalc: number;
  df: number;
  ss: number;
  ms: number;
  pValue: number;
  significance: 'ns' | '*' | '**';
}

export interface AnalysisResult {
  traitStats: Record<string, TraitStats>;
  anovaResults: Record<string, AnovaResult>;
  postHocResults: Record<string, PostHocResult>;
  bartlettResults?: Record<string, BartlettResult>;
  correlationMatrix?: CorrelationMatrix;
  regressionResults?: RegressionResult[];
  polynomialResponses?: PolynomialResponseResult[];
  contrasts?: Record<string, OrthogonalContrast[]>;
  softwareCode?: SoftwareCodePack;
  interactionSlices?: Record<string, InteractionSlice[]>;
}
