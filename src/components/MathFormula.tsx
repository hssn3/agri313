import React from 'react';

/**
 * MathFormula.tsx
 * رندرکننده اختصاصی، سبک و آفلاین فرمول‌های ریاضی (بدون وابستگی بیرونی)
 * با پشتیبانی کامل از کسرهای عمودی، رادیکال، زیرنویس، توان، سیگما، خط میانگین
 * به همراه فرهنگ جامع دوزبانه (فارسی + انگلیسی) نمادها و مخفف‌های آمار کشاورزی
 */

export interface MathSymbolDef {
  key: string;
  math: string;
  fa: string;
  en: string;
  detail?: string;
}

export const MATH_SYMBOLS: Record<string, MathSymbolDef> = {
  CF: {
    key: 'CF',
    math: 'CF',
    fa: 'ضریب تصحیح',
    en: 'Correction Factor',
    detail: 'مربع مجموع کل تقسیم بر تعداد کل مشاهدات جهت خالص‌سازی مجموع مربعات',
  },
  G: {
    key: 'G',
    math: 'G',
    fa: 'مجموع کل مشاهدات',
    en: 'Grand Total',
    detail: 'حاصل‌جمع تمام داده‌های عددی ثبت‌شده در آزمایش',
  },
  G_prime: {
    key: 'G_prime',
    math: "G'",
    fa: 'مجموع کل مشاهدات موجود',
    en: 'Total of Existing Observations',
    detail: 'مجموع همه داده‌های موجود بدون احتساب کرت گمشده',
  },
  N: {
    key: 'N',
    math: 'N',
    fa: 'تعداد کل مشاهدات',
    en: 'Total Observations',
    detail: 'تعداد کل داده‌های عددی آزمایش',
  },
  t: {
    key: 't',
    math: 't',
    fa: 'تعداد تیمارها',
    en: 'Number of Treatments',
  },
  r: {
    key: 'r',
    math: 'r',
    fa: 'تعداد تکرارها / بلوک‌ها',
    en: 'Number of Replications / Blocks',
  },
  r_lsd: {
    key: 'r_lsd',
    math: 'r',
    fa: 'بُعد مربع لاتین (تعداد تیمار = ردیف = ستون)',
    en: 'Latin Square Order (Rows = Columns = Treatments)',
    detail: 'در مربع لاتین تعداد کل مشاهدات برابر r × r = r² است',
  },
  r_i: {
    key: 'r_i',
    math: 'r_i',
    fa: 'تعداد تکرار تیمار iام',
    en: 'Replications of Treatment i',
    detail: 'تعداد مشاهدات هر تیمار در طرح نامتعادل',
  },
  s: {
    key: 's',
    math: 's',
    fa: 'تعداد نمونه فرعی در هر واحد آزمایشی',
    en: 'Subsamples per Experimental Unit',
  },
  a: {
    key: 'a',
    math: 'a',
    fa: 'تعداد سطوح عامل A (یا کرت اصلی)',
    en: 'Levels of Factor A (Main-Plot)',
  },
  b: {
    key: 'b',
    math: 'b',
    fa: 'تعداد سطوح عامل B (یا کرت فرعی)',
    en: 'Levels of Factor B (Sub-Plot)',
  },
  SOV: {
    key: 'SOV',
    math: 'S.O.V',
    fa: 'منبع تغییرات',
    en: 'Source of Variation',
  },
  df: {
    key: 'df',
    math: 'df',
    fa: 'درجه آزادی',
    en: 'Degrees of Freedom',
  },
  df_B: {
    key: 'df_B',
    math: 'df_B',
    fa: 'درجه آزادی بلوک‌ها',
    en: 'Block Degrees of Freedom',
  },
  df_t: {
    key: 'df_t',
    math: 'df_t',
    fa: 'درجه آزادی تیمارها',
    en: 'Treatment Degrees of Freedom',
  },
  df_E: {
    key: 'df_E',
    math: 'df_E',
    fa: 'درجه آزادی خطای آزمایشی',
    en: 'Error Degrees of Freedom',
  },
  df_crd: {
    key: 'df_crd',
    math: 'df_{crd}',
    fa: 'درجه آزادی خطا در حالت طرح کاملاً تصادفی معادل',
    en: 'Equivalent CRD Error df',
  },
  SS: {
    key: 'SS',
    math: 'SS',
    fa: 'مجموع مربعات',
    en: 'Sum of Squares',
  },
  SS_Tot: {
    key: 'SS_Tot',
    math: 'SS_{Tot}',
    fa: 'مجموع مربعات کل',
    en: 'Total Sum of Squares',
  },
  SS_trt: {
    key: 'SS_trt',
    math: 'SS_{trt}',
    fa: 'مجموع مربعات تیمارها',
    en: 'Treatment Sum of Squares',
  },
  SS_t: {
    key: 'SS_t',
    math: 'SS_t',
    fa: 'مجموع مربعات تیمارها',
    en: 'Treatment Sum of Squares',
  },
  SS_B: {
    key: 'SS_B',
    math: 'SS_B',
    fa: 'مجموع مربعات بلوک‌ها',
    en: 'Block Sum of Squares',
  },
  SS_B_fac: {
    key: 'SS_B_fac',
    math: 'SS_B',
    fa: 'مجموع مربعات عامل B',
    en: 'Factor B Sum of Squares',
  },
  SS_A: {
    key: 'SS_A',
    math: 'SS_A',
    fa: 'مجموع مربعات عامل A',
    en: 'Factor A Sum of Squares',
  },
  SS_AB: {
    key: 'SS_AB',
    math: 'SS_{AB}',
    fa: 'مجموع مربعات اثر متقابل A×B',
    en: 'Interaction (A×B) Sum of Squares',
  },
  SS_R: {
    key: 'SS_R',
    math: 'SS_R',
    fa: 'مجموع مربعات ردیف‌ها',
    en: 'Row Sum of Squares',
  },
  SS_C: {
    key: 'SS_C',
    math: 'SS_C',
    fa: 'مجموع مربعات ستون‌ها',
    en: 'Column Sum of Squares',
  },
  SS_E: {
    key: 'SS_E',
    math: 'SS_E',
    fa: 'مجموع مربعات خطای آزمایشی',
    en: 'Experimental Error Sum of Squares',
  },
  SS_Ea: {
    key: 'SS_Ea',
    math: 'SS_{Ea}',
    fa: 'مجموع مربعات خطای الف (کرت اصلی)',
    en: 'Main-Plot Error (Error a) SS',
  },
  SS_Eb: {
    key: 'SS_Eb',
    math: 'SS_{Eb}',
    fa: 'مجموع مربعات خطای ب (کرت فرعی)',
    en: 'Sub-Plot Error (Error b) SS',
  },
  SS_EU: {
    key: 'SS_EU',
    math: 'SS_{EU}',
    fa: 'مجموع مربعات بین واحدهای آزمایشی',
    en: 'Experimental Units Sum of Squares',
  },
  SS_ES: {
    key: 'SS_ES',
    math: 'SS_{ES}',
    fa: 'مجموع مربعات خطای نمونه‌برداری (درون واحدها)',
    en: 'Sampling Error Sum of Squares',
  },
  MS: {
    key: 'MS',
    math: 'MS',
    fa: 'میانگین مربعات',
    en: 'Mean Square (SS ÷ df)',
  },
  MS_trt: {
    key: 'MS_trt',
    math: 'MS_{trt}',
    fa: 'میانگین مربعات تیمارها',
    en: 'Treatment Mean Square',
  },
  MS_E: {
    key: 'MS_E',
    math: 'MS_E',
    fa: 'میانگین مربعات خطای آزمایشی',
    en: 'Mean Square Error (MSE)',
  },
  MS_Ea: {
    key: 'MS_Ea',
    math: 'MS_{Ea}',
    fa: 'میانگین مربعات خطای الف (کرت اصلی)',
    en: 'Main-Plot Error Mean Square (Error a)',
  },
  MS_Eb: {
    key: 'MS_Eb',
    math: 'MS_{Eb}',
    fa: 'میانگین مربعات خطای ب (کرت فرعی)',
    en: 'Sub-Plot Error Mean Square (Error b)',
  },
  MS_ES: {
    key: 'MS_ES',
    math: 'MS_{ES}',
    fa: 'میانگین مربعات خطای نمونه‌برداری',
    en: 'Sampling Error Mean Square',
  },
  MS_B: {
    key: 'MS_B',
    math: 'MS_B',
    fa: 'میانگین مربعات بلوک‌ها',
    en: 'Block Mean Square',
  },
  MS_R: {
    key: 'MS_R',
    math: 'MS_R',
    fa: 'میانگین مربعات ردیف‌ها',
    en: 'Row Mean Square',
  },
  MS_C: {
    key: 'MS_C',
    math: 'MS_C',
    fa: 'میانگین مربعات ستون‌ها',
    en: 'Column Mean Square',
  },
  MS_AB: {
    key: 'MS_AB',
    math: 'MS_{AB}',
    fa: 'میانگین مربعات اثر متقابل A×B',
    en: 'Interaction Mean Square',
  },
  EMS: {
    key: 'EMS',
    math: 'EMS',
    fa: 'امید ریاضی میانگین مربعات',
    en: 'Expected Mean Square',
    detail: 'ترکیب مؤلفه‌های واریانس که مخرج صحیح آزمون F را مشخص می‌کند',
  },
  F: {
    key: 'F',
    math: 'F',
    fa: 'آماره آزمون F (فیشر)',
    en: 'F-Statistic (Variance Ratio)',
  },
  F_AB: {
    key: 'F_AB',
    math: 'F_{AB}',
    fa: 'آماره F اثر متقابل A×B',
    en: 'Interaction F-Statistic',
  },
  CV: {
    key: 'CV',
    math: 'CV\\%',
    fa: 'ضریب تغییرات آزمایشی',
    en: 'Coefficient of Variation',
    detail: 'معیار دقت آزمایش به درصد (زیر ۱۰٪ عالی، ۱۰ تا ۲۰٪ قابل قبول)',
  },
  CV_a: {
    key: 'CV_a',
    math: 'CV_a',
    fa: 'ضریب تغییرات کرت اصلی (خطای الف)',
    en: 'Main-Plot Coefficient of Variation',
  },
  CV_b: {
    key: 'CV_b',
    math: 'CV_b',
    fa: 'ضریب تغییرات کرت فرعی (خطای ب)',
    en: 'Sub-Plot Coefficient of Variation',
  },
  RE: {
    key: 'RE',
    math: 'RE\\%',
    fa: 'کارآیی (سودمندی) نسبی طرح',
    en: 'Relative Efficiency',
    detail: 'بالاتر از ۱۰۰٪ یعنی بلوک‌بندی باعث افزایش دقت نسبت به طرح پایه شده است',
  },
  RE_CRD: {
    key: 'RE_CRD',
    math: 'RE_{CRD}',
    fa: 'کارآیی نسبی مربع لاتین نسبت به طرح کاملاً تصادفی',
    en: 'Relative Efficiency vs. CRD',
  },
  y_bar: {
    key: 'y_bar',
    math: '\\bar{y}',
    fa: 'میانگین کل مشاهدات',
    en: 'Grand Mean',
  },
  y_ij: {
    key: 'y_ij',
    math: 'y_{ij}',
    fa: 'مقدار هر مشاهده منفرد',
    en: 'Individual Observation',
  },
  T_i: {
    key: 'T_i',
    math: 'T_i',
    fa: 'مجموع مشاهدات تیمار iام',
    en: 'Sum of Treatment i',
  },
  B_j: {
    key: 'B_j',
    math: 'B_j',
    fa: 'مجموع مشاهدات بلوک jام',
    en: 'Sum of Block j',
  },
  B_j_fac: {
    key: 'B_j_fac',
    math: 'B_j',
    fa: 'مجموع مشاهدات سطح jام عامل B',
    en: 'Sum of Factor B Level j',
  },
  A_i: {
    key: 'A_i',
    math: 'A_i',
    fa: 'مجموع مشاهدات سطح iام عامل A',
    en: 'Sum of Factor A Level i',
  },
  AB_ij: {
    key: 'AB_ij',
    math: '(AB)_{ij}',
    fa: 'مجموع مشاهدات ترکیب تیماری سطح i از A و j از B',
    en: 'Sum of Treatment Combination A_i B_j',
  },
  R_i: {
    key: 'R_i',
    math: 'R_i',
    fa: 'مجموع مشاهدات ردیف iام',
    en: 'Sum of Row i',
  },
  C_j: {
    key: 'C_j',
    math: 'C_j',
    fa: 'مجموع مشاهدات ستون jام',
    en: 'Sum of Column j',
  },
  X_ij_dot: {
    key: 'X_ij_dot',
    math: 'X_{ij.}',
    fa: 'مجموع نمونه‌های فرعی در هر واحد آزمایشی',
    en: 'Experimental Unit Total',
  },
  X_i_ddot: {
    key: 'X_i_ddot',
    math: 'X_{i..}',
    fa: 'مجموع کل مشاهدات تیمار iام',
    en: 'Treatment Total Across Units & Subsamples',
  },
  S_d_bar: {
    key: 'S_d_bar',
    math: 'S_{\\bar{d}}',
    fa: 'خطای معیار تفاضل دو میانگین',
    en: 'Standard Error of Difference Between Two Means',
  },
  S_X_bar: {
    key: 'S_X_bar',
    math: 'S_{\\bar{X}}',
    fa: 'خطای معیار میانگین هر تیمار',
    en: 'Standard Error of Treatment Mean',
  },
  sigma: {
    key: 'sigma',
    math: '\\sigma^2',
    fa: 'مؤلفه واریانس جامعه',
    en: 'Variance Component',
    detail: 'σ_e² خطای آزمایشی، σ_t² تیمار، σ_b² بلوک، σ_es² خطای نمونه‌برداری',
  },
  mu: {
    key: 'mu',
    math: '\\mu',
    fa: 'میانگین کل جامعه',
    en: 'Overall Population Mean',
  },
  tau: {
    key: 'tau',
    math: '\\tau_i',
    fa: 'اثر تیمار iام',
    en: 'Effect of Treatment i',
  },
  beta: {
    key: 'beta',
    math: '\\beta_j',
    fa: 'اثر بلوک (تکرار) jام',
    en: 'Effect of Block / Replication j',
  },
  rho: {
    key: 'rho',
    math: '\\rho_j',
    fa: 'اثر ردیف (یا تکرار در کرت خردشده)',
    en: 'Row / Replication Effect',
  },
  kappa: {
    key: 'kappa',
    math: '\\kappa_k',
    fa: 'اثر ستون kام',
    en: 'Column Effect',
  },
  eps: {
    key: 'eps',
    math: '\\varepsilon',
    fa: 'خطای تصادفی آزمایشی',
    en: 'Experimental Error',
  },
  delta: {
    key: 'delta',
    math: '\\delta',
    fa: 'خطای نمونه‌برداری درون واحد آزمایشی',
    en: 'Sampling Error',
  },
  c_i: {
    key: 'c_i',
    math: 'c_i',
    fa: 'ضریب خطی مقایسه گروهی برای تیمار iام',
    en: 'Contrast Coefficient for Treatment i',
  },
  chi2: {
    key: 'chi2',
    math: '\\chi^2',
    fa: 'آماره کای‌دو (آزمون بارتلت)',
    en: "Chi-Square Statistic (Bartlett's Test)",
  },
  S_p2: {
    key: 'S_p2',
    math: 'S_p^2',
    fa: 'واریانس ادغام‌شده (مشترک)',
    en: 'Pooled Variance',
  },
  R2: {
    key: 'R2',
    math: 'R^2',
    fa: 'ضریب تبیین (تشخیص)',
    en: 'Coefficient of Determination',
  },
  LSD: {
    key: 'LSD',
    math: 'LSD',
    fa: 'حداقل اختلاف معنی‌دار',
    en: 'Least Significant Difference',
  },
  HSD: {
    key: 'HSD',
    math: 'HSD',
    fa: 'تفاوت معنی‌دار صادقانه (توکی)',
    en: 'Honestly Significant Difference (Tukey)',
  },
  LSR: {
    key: 'LSR',
    math: 'LSR',
    fa: 'کمترین دامنه معنی‌دار (دانکن)',
    en: 'Least Significant Range (Duncan)',
  },
  SNK: {
    key: 'SNK',
    math: 'SNK',
    fa: 'آزمون استیودنت-نیومن-کولز',
    en: 'Student-Newman-Keuls',
  },
  Y_miss: {
    key: 'Y_miss',
    math: 'Y',
    fa: 'مقدار برآوردی مشاهده گمشده',
    en: 'Estimated Missing Observation',
  },
  B_miss: {
    key: 'B_miss',
    math: 'B',
    fa: 'مجموع مشاهدات موجود در بلوک دارای داده گمشده',
    en: 'Existing Total of Block with Missing Plot',
  },
  T_miss: {
    key: 'T_miss',
    math: 'T',
    fa: 'مجموع مشاهدات موجود تیمار دارای داده گمشده',
    en: 'Existing Total of Treatment with Missing Plot',
  },
  R_miss: {
    key: 'R_miss',
    math: 'R',
    fa: 'مجموع مشاهدات موجود در ردیف دارای داده گمشده',
    en: 'Existing Row Total',
  },
  C_miss: {
    key: 'C_miss',
    math: 'C',
    fa: 'مجموع مشاهدات موجود در ستون دارای داده گمشده',
    en: 'Existing Column Total',
  },
  W_miss: {
    key: 'W_miss',
    math: 'W',
    fa: 'مجموع کرت اصلی دارای داده گمشده در همان تکرار',
    en: 'Existing Main-Plot Total in Same Replication',
  },
  n_obs: {
    key: 'n_obs',
    math: 'n',
    fa: 'تعداد مشاهدات معتبر',
    en: 'Sample Size / Observations Count',
  },
  SE: {
    key: 'SE',
    math: 'SE',
    fa: 'خطای معیار میانگین',
    en: 'Standard Error of Mean (SD ÷ √n)',
  },
  SD: {
    key: 'SD',
    math: 'SD',
    fa: 'انحراف معیار',
    en: 'Standard Deviation',
  },
  S_i2: {
    key: 'S_i2',
    math: 'S_i^2',
    fa: 'واریانس درون تیمار iام',
    en: 'Within-Treatment Variance',
  },
  SW: {
    key: 'SW',
    math: 'W',
    fa: 'آماره آزمون نرمالیته شاپیرو-ویلک',
    en: 'Shapiro-Wilk Normality Statistic',
    detail: 'اگر p-value بزرگ‌تر از ۰٫۰۵ باشد، توزیع داده‌ها نرمال است',
  },
  p_val: {
    key: 'p_val',
    math: 'p',
    fa: 'سطح احتمال خطا',
    en: 'Probability Value (p-value)',
    detail: 'کمتر از ۰٫۰۵ معنی‌دار (*) و کمتر از ۰٫۰۱ بسیار معنی‌دار (**)',
  },
  d_i: {
    key: 'd_i',
    math: 'd_i',
    fa: 'ضریب خطی مقایسه گروهی دوم (برای بررسی تعامد)',
    en: 'Second Contrast Coefficient',
  },
  SS_contrast: {
    key: 'SS_contrast',
    math: 'SS_C',
    fa: 'مجموع مربعات مقایسه گروهی (کنتراست)',
    en: 'Contrast Sum of Squares (df = 1)',
  },
  Dunnett_D: {
    key: 'Dunnett_D',
    math: 'd',
    fa: 'مقدار بحرانی آزمون دانت (مقایسه با شاهد)',
    en: "Dunnett's Critical Value (vs. Control)",
  },
  y_hat: {
    key: 'y_hat',
    math: '\\hat{y}',
    fa: 'مقدار پیش‌بینی‌شده صفت وابسته',
    en: 'Predicted Response Value',
  },
  r_corr: {
    key: 'r_corr',
    math: 'r',
    fa: 'ضریب همبستگی پیرسون (بین ۱- تا ۱+)',
    en: 'Pearson Correlation Coefficient',
  },
  Y_model: {
    key: 'Y_model',
    math: 'Y_{ij}',
    fa: 'مقدار مشاهده‌شده صفت در واحد آزمایشی',
    en: 'Observed Trait Value',
  },
  A_fac: {
    key: 'A_fac',
    math: 'A_i',
    fa: 'اثر سطح iام عامل اول (A)',
    en: 'Main Effect of Factor A',
  },
  B_fac: {
    key: 'B_fac',
    math: 'B_j',
    fa: 'اثر سطح jام عامل دوم (B)',
    en: 'Main Effect of Factor B',
  },
  AB_fac: {
    key: 'AB_fac',
    math: '(A \\times B)_{ij}',
    fa: 'اثر متقابل دو عامل A و B',
    en: 'Interaction Effect (A × B)',
  },
  rho_A: {
    key: 'rho_A',
    math: '(\\rho \\times A)_{ik}',
    fa: 'خطای کرت اصلی (خطای الف)',
    en: 'Main-Plot Error (Error a)',
  },
};

/**
 * استخراج خودکار نمادهای موجود در یک فرمول LaTeX جهت نمایش راهنمای دوزبانه زیر هر فرمول
 */
export function extractFormulaSymbols(formulaTex: string, isLatinSquare = false): MathSymbolDef[] {
  const keys: string[] = [];
  const add = (k: string) => {
    if (MATH_SYMBOLS[k] && !keys.includes(k)) keys.push(k);
  };

  if (/\bCF\b/.test(formulaTex)) add('CF');
  if (/\bSS_\{?Tot\}?|\bSS_\{?Total\}?/.test(formulaTex)) add('SS_Tot');
  if (/\bSS_\{?trt\}?/.test(formulaTex)) add('SS_trt');
  if (/\bSS_t\b/.test(formulaTex)) add('SS_t');
  if (/\bSS_\{?EU\}?/.test(formulaTex)) add('SS_EU');
  if (/\bSS_\{?ES\}?/.test(formulaTex)) add('SS_ES');
  if (/\bSS_\{?Ea\}?/.test(formulaTex)) add('SS_Ea');
  if (/\bSS_\{?Eb\}?/.test(formulaTex)) add('SS_Eb');
  if (/\bSS_E\b/.test(formulaTex)) add('SS_E');
  const isFactorialCtx = /\ba\b|\bSS_A\b|\bA_i\b/.test(formulaTex);
  if (/\bSS_A\b/.test(formulaTex)) add('SS_A');
  if (/\bSS_B\b/.test(formulaTex)) add(isFactorialCtx ? 'SS_B_fac' : 'SS_B');
  if (/\bSS_\{?AB\}?/.test(formulaTex)) add('SS_AB');
  if (/\bSS_R\b/.test(formulaTex)) add('SS_R');
  if (/\bSS_C\b/.test(formulaTex)) add('SS_C');

  if (/\bMS_\{?trt\}?/.test(formulaTex)) add('MS_trt');
  if (/\bMS_\{?Ea\}?/.test(formulaTex)) add('MS_Ea');
  if (/\bMS_\{?Eb\}?/.test(formulaTex)) add('MS_Eb');
  if (/\bMS_\{?ES\}?/.test(formulaTex)) add('MS_ES');
  if (/\bMS_E\b/.test(formulaTex)) add('MS_E');
  if (/\bMS_B\b/.test(formulaTex)) add('MS_B');
  if (/\bMS_R\b/.test(formulaTex)) add('MS_R');
  if (/\bMS_C\b/.test(formulaTex)) add('MS_C');
  if (/\bMS_\{?AB\}?/.test(formulaTex)) add('MS_AB');

  if (/\bRE_\{?CRD\}?/.test(formulaTex)) add('RE_CRD');
  else if (/\bRE\b/.test(formulaTex)) add('RE');

  if (/\bCV_a\b/.test(formulaTex)) add('CV_a');
  if (/\bCV_b\b/.test(formulaTex)) add('CV_b');
  if (/\bCV\b/.test(formulaTex)) add('CV');

  if (/\bF_\{?AB\}?/.test(formulaTex)) add('F_AB');
  else if (/^F\s*=|\bF\s*=/.test(formulaTex)) add('F');

  if (/S_\{\\bar\{d\}\}/.test(formulaTex)) add('S_d_bar');
  if (/S_\{\\bar\{X\}\}/.test(formulaTex)) add('S_X_bar');

  if (/\bdf_B\b/.test(formulaTex)) add('df_B');
  if (/\bdf_t\b/.test(formulaTex)) add('df_t');
  if (/\bdf_E\b/.test(formulaTex)) add('df_E');
  if (/\bdf_\{?crd\}?/.test(formulaTex)) add('df_crd');

  if (/\bG'/.test(formulaTex)) add('G_prime');
  else if (/\bG\b/.test(formulaTex)) add('G');
  if (/\bN\b/.test(formulaTex)) add('N');
  if (/\\bar\{y\}|\\bar\{X\}/.test(formulaTex)) add('y_bar');
  if (/y_\{ij\}|y\^2/.test(formulaTex)) add('y_ij');
  if (/X_\{ij\.\}/.test(formulaTex)) add('X_ij_dot');
  if (/X_\{i\.\.\}/.test(formulaTex)) add('X_i_ddot');
  if (/T_i|T_k/.test(formulaTex)) add('T_i');
  if (/B_j/.test(formulaTex)) add(isFactorialCtx ? 'B_j_fac' : 'B_j');
  if (/A_i/.test(formulaTex)) add('A_i');
  if (/\(AB\)_\{ij\}/.test(formulaTex)) add('AB_ij');
  if (/R_i/.test(formulaTex)) add('R_i');
  if (/C_j/.test(formulaTex)) add('C_j');
  if (/r_i/.test(formulaTex)) add('r_i');

  if (/\ba\b/.test(formulaTex)) add('a');
  if (/\bb\b/.test(formulaTex)) add('b');
  if (/\bt\b/.test(formulaTex)) add('t');
  if (/\br\b|\br\^2/.test(formulaTex)) add(isLatinSquare || /r\^2/.test(formulaTex) ? 'r_lsd' : 'r');
  if (/\bs\b/.test(formulaTex)) add('s');

  return keys.map(k => MATH_SYMBOLS[k]);
}

// ============================================================================
// پارسر سبک و دقیق LaTeX → React Nodes (کسر واقعی، رادیکال، زیرنویس، توان، سیگما)
// ============================================================================

const GREEK_MAP: Record<string, string> = {
  sigma: 'σ',
  mu: 'μ',
  tau: 'τ',
  beta: 'β',
  rho: 'ρ',
  kappa: 'κ',
  varepsilon: 'ε',
  epsilon: 'ε',
  delta: 'δ',
  chi: 'χ',
  alpha: 'α',
  gamma: 'γ',
  lambda: 'λ',
  pi: 'π',
  Delta: 'Δ',
  Sigma: 'Σ',
};

const OP_MAP: Record<string, string> = {
  cdot: '·',
  times: '×',
  div: '÷',
  pm: '±',
  le: '≤',
  leq: '≤',
  ge: '≥',
  geq: '≥',
  ne: '≠',
  neq: '≠',
  approx: '≈',
  perp: '⊥',
  to: '→',
  Rightarrow: '⇒',
  infty: '∞',
  '%': '%',
  ';': '\u2004',
  ',': '\u2009',
  quad: '\u2003',
};

const UPRIGHT_IDENTIFIERS = new Set([
  'CF', 'SS', 'MS', 'MSE', 'EMS', 'CV', 'RE', 'df', 'LSD', 'HSD', 'LSR', 'SNK',
  'EU', 'ES', 'Ea', 'Eb', 'Tot', 'Total', 'trt', 'Treatment', 'Error', 'Block',
  'Row', 'Column', 'CRD', 'crd', 'RCBD', 'log', 'ln', 'arcsin', 'sin', 'cos', 'opt', 'max', 'min',
]);

function readBraced(src: string, pos: number): { content: string; next: number } {
  while (pos < src.length && src[pos] === ' ') pos++;
  if (pos >= src.length) return { content: '', next: pos };
  if (src[pos] !== '{') {
    if (src[pos] === '\\') {
      let end = pos + 1;
      if (end < src.length && /[a-zA-Z]/.test(src[end])) {
        while (end < src.length && /[a-zA-Z]/.test(src[end])) end++;
      } else {
        end++;
      }
      return { content: src.slice(pos, end), next: end };
    }
    return { content: src[pos], next: pos + 1 };
  }
  let depth = 0;
  let i = pos;
  for (; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') {
      depth--;
      if (depth === 0) {
        return { content: src.slice(pos + 1, i), next: i + 1 };
      }
    }
  }
  return { content: src.slice(pos + 1), next: src.length };
}

function parseMath(src: string, keyPrefix = 'm'): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let i = 0;
  let k = 0;

  const attachScripts = (base: React.ReactNode, curPos: number): { node: React.ReactNode; next: number } => {
    let p = curPos;
    let sub: string | null = null;
    let sup: string | null = null;

    while (p < src.length) {
      if (src[p] === '_' && sub === null) {
        const res = readBraced(src, p + 1);
        sub = res.content;
        p = res.next;
      } else if (src[p] === '^' && sup === null) {
        const res = readBraced(src, p + 1);
        sup = res.content;
        p = res.next;
      } else {
        break;
      }
    }

    if (sub === null && sup === null) return { node: base, next: p };

    if (sub !== null && sup !== null) {
      return {
        node: (
          <span key={`${keyPrefix}-ss-${k++}`} className="inline-flex items-baseline">
            {base}
            <span className="inline-flex flex-col leading-none text-[0.68em] ml-[1px] -my-1 align-middle">
              <span className="leading-tight -mb-0.5">{parseMath(sup, `${keyPrefix}-p${k}`)}</span>
              <span className="leading-tight opacity-90">{parseMath(sub, `${keyPrefix}-b${k}`)}</span>
            </span>
          </span>
        ),
        next: p,
      };
    }

    if (sub !== null) {
      return {
        node: (
          <span key={`${keyPrefix}-sub-${k++}`} className="inline-flex items-baseline">
            {base}
            <sub className="text-[0.72em] leading-none ml-[1px] bottom-[-0.2em] relative">
              {parseMath(sub, `${keyPrefix}-b${k}`)}
            </sub>
          </span>
        ),
        next: p,
      };
    }

    return {
      node: (
        <span key={`${keyPrefix}-sup-${k++}`} className="inline-flex items-baseline">
          {base}
          <sup className="text-[0.72em] leading-none ml-[1px] top-[-0.45em] relative">
            {parseMath(sup!, `${keyPrefix}-p${k}`)}
          </sup>
        </span>
      ),
      next: p,
    };
  };

  while (i < src.length) {
    const ch = src[i];

    // فضای خالی
    if (ch === ' ') {
      i++;
      continue;
    }

    // دستورات LaTeX
    if (ch === '\\') {
      let end = i + 1;
      if (end < src.length && /[a-zA-Z]/.test(src[end])) {
        while (end < src.length && /[a-zA-Z]/.test(src[end])) end++;
      } else if (end < src.length) {
        end++;
      }
      const cmd = src.slice(i + 1, end);
      i = end;

      if (cmd === 'frac') {
        const num = readBraced(src, i);
        const den = readBraced(src, num.next);
        i = den.next;
        const fracNode = (
          <span
            key={`${keyPrefix}-f-${k++}`}
            className="inline-flex flex-col items-center justify-center align-middle mx-1 px-0.5 leading-tight"
          >
            <span className="px-1.5 pb-[2px] text-[0.92em] whitespace-nowrap">
              {parseMath(num.content, `${keyPrefix}-fn${k}`)}
            </span>
            <span className="w-full border-t border-current opacity-85" />
            <span className="px-1.5 pt-[2px] text-[0.92em] whitespace-nowrap">
              {parseMath(den.content, `${keyPrefix}-fd${k}`)}
            </span>
          </span>
        );
        const attached = attachScripts(fracNode, i);
        nodes.push(attached.node);
        i = attached.next;
        continue;
      }

      if (cmd === 'sqrt') {
        const inner = readBraced(src, i);
        i = inner.next;
        const sqrtNode = (
          <span key={`${keyPrefix}-sq-${k++}`} className="inline-flex items-stretch align-middle mx-0.5">
            <svg
              viewBox="0 0 12 24"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="w-[0.62em] min-w-[8px] self-stretch shrink-0 overflow-visible"
            >
              <polyline
                points="0.5,14 3.5,14 6.2,22.5 10.5,1 12,1"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </svg>
            <span className="inline-flex items-center border-t-[1.5px] border-current px-1 pt-[2px]">
              {parseMath(inner.content, `${keyPrefix}-sqi${k}`)}
            </span>
          </span>
        );
        const attached = attachScripts(sqrtNode, i);
        nodes.push(attached.node);
        i = attached.next;
        continue;
      }

      if (cmd === 'bar' || cmd === 'overline') {
        const inner = readBraced(src, i);
        i = inner.next;
        const barNode = (
          <span
            key={`${keyPrefix}-bar-${k++}`}
            className="inline-block border-t border-current leading-[1.05] pt-[1px] mx-[1px]"
          >
            {parseMath(inner.content, `${keyPrefix}-bi${k}`)}
          </span>
        );
        const attached = attachScripts(barNode, i);
        nodes.push(attached.node);
        i = attached.next;
        continue;
      }

      if (cmd === 'hat') {
        const inner = readBraced(src, i);
        i = inner.next;
        const txt = inner.content.trim();
        const hatNode = (
          <span key={`${keyPrefix}-hat-${k++}`} className="relative inline-block mx-[1px]">
            {txt === 'y' ? 'ŷ' : txt === 'Y' ? 'Ŷ' : (
              <>
                <span className="absolute -top-[0.55em] left-1/2 -translate-x-1/2 text-[0.7em]">^</span>
                {parseMath(txt, `${keyPrefix}-hi${k}`)}
              </>
            )}
          </span>
        );
        const attached = attachScripts(hatNode, i);
        nodes.push(attached.node);
        i = attached.next;
        continue;
      }

      if (cmd === 'sum') {
        const sumBase = (
          <span key={`${keyPrefix}-sum-${k++}`} className="inline-block text-[1.22em] leading-none mx-0.5 font-normal">
            ∑
          </span>
        );
        const attached = attachScripts(sumBase, i);
        nodes.push(attached.node);
        i = attached.next;
        continue;
      }

      if (cmd === 'text' || cmd === 'mathrm') {
        const inner = readBraced(src, i);
        i = inner.next;
        nodes.push(
          <span key={`${keyPrefix}-tx-${k++}`} className="not-italic font-sans text-[0.88em]">
            {inner.content}
          </span>
        );
        continue;
      }

      if (cmd === 'left' || cmd === 'right') {
        continue;
      }

      if (GREEK_MAP[cmd]) {
        const gNode = <span key={`${keyPrefix}-g-${k++}`}>{GREEK_MAP[cmd]}</span>;
        const attached = attachScripts(gNode, i);
        nodes.push(attached.node);
        i = attached.next;
        continue;
      }

      if (OP_MAP[cmd]) {
        nodes.push(
          <span key={`${keyPrefix}-op-${k++}`} className="mx-0.5">
            {OP_MAP[cmd]}
          </span>
        );
        continue;
      }

      nodes.push(<span key={`${keyPrefix}-u-${k++}`}>{cmd}</span>);
      continue;
    }

    // بلوک داخل آکولاد
    if (ch === '{') {
      const grp = readBraced(src, i);
      i = grp.next;
      const gNode = <span key={`${keyPrefix}-gr-${k++}`}>{parseMath(grp.content, `${keyPrefix}-gr${k}`)}</span>;
      const attached = attachScripts(gNode, i);
      nodes.push(attached.node);
      i = attached.next;
      continue;
    }

    // پرانتز و کروشه (برای پشتیبانی از توان/زیرنویس روی پرانتز مثل (AB)_{ij}^2)
    if (ch === '(' || ch === '[') {
      const closeCh = ch === '(' ? ')' : ']';
      let depth = 0;
      let j = i;
      for (; j < src.length; j++) {
        if (src[j] === ch) depth++;
        else if (src[j] === closeCh) {
          depth--;
          if (depth === 0) break;
        }
      }
      if (j < src.length && src[j] === closeCh) {
        const inner = src.slice(i + 1, j);
        i = j + 1;
        const pNode = (
          <span key={`${keyPrefix}-p-${k++}`} className="inline-flex items-center">
            <span>{ch}</span>
            {parseMath(inner, `${keyPrefix}-pi${k}`)}
            <span>{closeCh}</span>
          </span>
        );
        const attached = attachScripts(pNode, i);
        nodes.push(attached.node);
        i = attached.next;
        continue;
      }
    }

    // عملگرهای دودویی با فاصله‌گذاری استاندارد ریاضی
    if ('=+-×÷±≤≥≠≈<>'.includes(ch)) {
      nodes.push(
        <span key={`${keyPrefix}-bin-${k++}`} className="mx-1 font-normal">
          {ch === '-' ? '−' : ch}
        </span>
      );
      i++;
      continue;
    }

    // ویرگول و نقطه-ویرگول
    if (ch === ',' || ch === ';') {
      nodes.push(
        <span key={`${keyPrefix}-sep-${k++}`} className="mr-1.5">
          {ch}
        </span>
      );
      i++;
      continue;
    }

    // اعداد
    if (/[0-9]/.test(ch)) {
      let j = i;
      while (j < src.length && /[0-9.]/.test(src[j])) j++;
      const numStr = src.slice(i, j);
      i = j;
      const nNode = <span key={`${keyPrefix}-num-${k++}`} className="not-italic">{numStr}</span>;
      const attached = attachScripts(nNode, i);
      nodes.push(attached.node);
      i = attached.next;
      continue;
    }

    // شناسه‌های حروفی (تک‌حرفی ایتالیک، مخفف‌های چندحرفی مستقیم مثل CF, SS, MS)
    if (/[a-zA-Z]/.test(ch)) {
      let j = i;
      while (j < src.length && /[a-zA-Z]/.test(src[j])) j++;
      const word = src.slice(i, j);
      i = j;
      const isUpright = UPRIGHT_IDENTIFIERS.has(word) || word.length >= 2;
      const wNode = (
        <span
          key={`${keyPrefix}-w-${k++}`}
          className={isUpright ? 'not-italic font-semibold tracking-tight' : 'italic'}
        >
          {word}
        </span>
      );
      const attached = attachScripts(wNode, i);
      nodes.push(attached.node);
      i = attached.next;
      continue;
    }

    // کاراکترهای یونیکد ریاضی (مثل σ, μ, τ, ², ³, ′, ·)
    const uNode = <span key={`${keyPrefix}-c-${k++}`}>{ch}</span>;
    i++;
    const attached = attachScripts(uNode, i);
    nodes.push(attached.node);
    i = attached.next;
  }

  return nodes;
}

/**
 * تبدیل خودکار رشته‌های نیمه‌ریاضی رایج (مثل σ_e² + r·σ_t² یا √(2·MS_Ea / rb)) به سینتکس تمیز MathFormula
 */
function normalizeMathInput(raw: string): string {
  let s = raw.trim();
  // تبدیل توان‌های یونیکد ² و ³ به ^2 و ^3 برای هم‌ترازی درست کنار زیرنویس‌ها
  s = s.replace(/²/g, '^2').replace(/³/g, '^3');
  // تبدیل زیرنویس‌های ساده چندکاراکتری مثل σ_es -> σ_{es}، MS_Ea -> MS_{Ea}، Y_ijk -> Y_{ijk}
  s = s.replace(/_([a-zA-Z0-9.]{2,})/g, '_{$1}');
  // تبدیل S_d̄ و S_X̄ به فرم استاندارد
  s = s.replace(/S_d̄/g, 'S_{\\bar{d}}').replace(/S_X̄/g, 'S_{\\bar{X}}');
  return s;
}

export const MathFormula: React.FC<{
  tex: string;
  block?: boolean;
  className?: string;
}> = ({ tex, block = false, className = '' }) => {
  const normalized = normalizeMathInput(tex);
  const content = parseMath(normalized, 'mf');

  if (block) {
    return (
      <div
        dir="ltr"
        className={`math-formula overflow-x-auto max-w-full py-1.5 px-2 text-center select-text ${className}`}
      >
        <span className="inline-flex items-center justify-center flex-nowrap whitespace-nowrap leading-normal">
          {content}
        </span>
      </div>
    );
  }

  return (
    <span
      dir="ltr"
      className={`math-formula inline-flex items-center align-baseline whitespace-nowrap ${className}`}
    >
      {content}
    </span>
  );
};

/** نمایش راهنمای دوزبانه (فارسی + انگلیسی) نمادهای یک فرمول خاص */
export const FormulaSymbolChips: React.FC<{
  symbols: MathSymbolDef[];
  darkTheme?: boolean;
  className?: string;
}> = ({ symbols, darkTheme = false, className = '' }) => {
  if (!symbols.length) return null;
  return (
    <div
      className={`flex flex-wrap gap-1.5 pt-1.5 ${className}`}
      dir="rtl"
    >
      {symbols.map(sym => (
        <span
          key={sym.key}
          title={sym.detail || `${sym.fa} (${sym.en})`}
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[11px] leading-snug border ${
            darkTheme
              ? 'bg-slate-900/90 border-slate-700/80 text-slate-200'
              : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
          }`}
        >
          <span
            className={`font-bold px-1 rounded ${
              darkTheme
                ? 'bg-indigo-500/20 text-amber-300'
                : 'bg-indigo-100/80 dark:bg-indigo-900/50 text-indigo-800 dark:text-amber-300'
            }`}
          >
            <MathFormula tex={sym.math} />
          </span>
          <span className="font-bold">{sym.fa}</span>
          <span className={`text-[10px] ${darkTheme ? 'text-slate-400' : 'text-slate-400 dark:text-slate-400'}`} dir="ltr">
            ({sym.en})
          </span>
        </span>
      ))}
    </div>
  );
};

/** کارت راهنمای جامع دوزبانه مخفف‌ها و نمادها برای هر بخش (موبایل و دسکتاپ) */
export const BilingualGlossaryBox: React.FC<{
  title?: string;
  symbolKeys: string[];
  defaultOpen?: boolean;
}> = ({ title = '📖 راهنمای کامل نمادها و مخفف‌ها (فارسی و انگلیسی)', symbolKeys, defaultOpen = false }) => {
  const [open, setOpen] = React.useState(defaultOpen);
  const items = symbolKeys.map(k => MATH_SYMBOLS[k]).filter(Boolean);
  if (!items.length) return null;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 overflow-hidden text-xs">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="w-full px-4 py-2.5 flex items-center justify-between gap-2 font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800 transition-colors text-right"
      >
        <span className="flex items-center gap-2">
          <span>{open ? '▼' : '◀'}</span>
          <span>{title}</span>
        </span>
        <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400 shrink-0">
          {items.length} نماد
        </span>
      </button>
      {open && (
        <div className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {items.map(sym => (
            <div
              key={sym.key}
              className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 p-2.5 flex items-start gap-2.5"
            >
              <div className="shrink-0 min-w-[3rem] px-2 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-amber-300 text-center font-bold text-xs">
                <MathFormula tex={sym.math} />
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="font-bold text-slate-800 dark:text-white leading-snug">{sym.fa}</div>
                <div className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium break-words" dir="ltr">
                  {sym.en}
                </div>
                {sym.detail && (
                  <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-relaxed pt-0.5">
                    {sym.detail}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
