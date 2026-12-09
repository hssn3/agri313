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

export interface MissingPlotEstimation {
  rowId?: string;
  treatment: string;
  rep?: number;
  row?: number;
  col?: number;
  estimatedValue: number;
  formula: string;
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
  note?: string;
  bookNote?: string;
  bookPage?: number;
}

/** خطاهای استاندارد چهارگانه مقایسه میانگین در طرح کرت‌های خردشده */
export interface SplitPlotSE {
  label: string;
  formula: string;
  seDiff: number;
  lsd05: number;
  dfLabel: string;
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

export interface SoftwareCodePack {
  sasCode: string;
  sasCodeClean?: string;
  sasOutput: string;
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
  correlationMatrix?: CorrelationMatrix;
  regressionResults?: RegressionResult[];
  polynomialResponses?: PolynomialResponseResult[];
  contrasts?: Record<string, OrthogonalContrast[]>;
  softwareCode?: SoftwareCodePack;
  interactionSlices?: Record<string, InteractionSlice[]>;
}
