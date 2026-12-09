/**
 * sampleData.ts — داده‌های نمونه استاندارد و معتبر برای ۵ طرح آزمایشی کشاورزی
 */
import type { DataRow, ExperimentalConfig, DesignType } from '../types/index.js';

export interface SampleDataset {
  id: string;
  title: string;
  cleanTitle: string;
  source: string;
  description: string;
  cleanDescription: string;
  bookChapter: string;
  bookPage: number;
  config: ExperimentalConfig;
  data: DataRow[];
}

// ================================================================
// ۱) CRD متعادل — مقایسه عملکرد چهار رقم گندم
// ================================================================
const CRD_SAMPLE: SampleDataset = {
  id: 'crd_balanced',
  title: 'مقایسه عملکرد چهار رقم گندم در طرح کاملاً تصادفی (CRD)',
  cleanTitle: 'مقایسه عملکرد ۴ رقم گندم (CRD متعادل)',
  source: 'کتاب «طرح‌های آزمایشی در علوم کشاورزی» دکتر سیدعلی پیغمبری — بخش ۳، ص ۳۲',
  description: 'مثال ۱-۳ کتاب: مقایسه عملکرد ۴ رقم گندم (A, B, C, D) در ۳ تکرار (کیلوگرم در کرت). مجموع کل=۷۲، F=۵.۶۰*، معنی‌دار در سطح ۵٪',
  cleanDescription: 'مقایسه عملکرد ۴ رقم گندم (A, B, C, D) در ۳ تکرار مساوی (کیلوگرم در کرت). مجموع کل=۷۲، F=۵.۶۰*، معنی‌دار در سطح ۵٪',
  bookChapter: 'بخش سوم: طرح کاملاً تصادفی (Completely Randomized Design)',
  bookPage: 32,
  config: {
    treatments: 4,
    replications: 3,
    traits: ['Yield'],
    traitLabels: { Yield: 'عملکرد دانه (کیلوگرم در کرت)' },
    researchTitle: 'مقایسه عملکرد ارقام گندم در طرح کاملاً تصادفی',
    researcherName: 'پژوهشگر نمونه',
    location: 'مزرعه آزمایشی',
    year: '۱۴۰۵',
    bookReference: 'بخش سوم، مثال ۱-۳، ص ۳۲',
  },
  data: [
    // تکرار ۱
    { id: 'crd_r1_t1', rep: 1, treatment: 'رقم A', values: { Yield: '4' } },
    { id: 'crd_r1_t2', rep: 1, treatment: 'رقم B', values: { Yield: '7' } },
    { id: 'crd_r1_t3', rep: 1, treatment: 'رقم C', values: { Yield: '9' } },
    { id: 'crd_r1_t4', rep: 1, treatment: 'رقم D', values: { Yield: '3' } },
    // تکرار ۲
    { id: 'crd_r2_t1', rep: 2, treatment: 'رقم A', values: { Yield: '9' } },
    { id: 'crd_r2_t2', rep: 2, treatment: 'رقم B', values: { Yield: '8' } },
    { id: 'crd_r2_t3', rep: 2, treatment: 'رقم C', values: { Yield: '8' } },
    { id: 'crd_r2_t4', rep: 2, treatment: 'رقم D', values: { Yield: '2' } },
    // تکرار ۳
    { id: 'crd_r3_t1', rep: 3, treatment: 'رقم A', values: { Yield: '5' } },
    { id: 'crd_r3_t2', rep: 3, treatment: 'رقم B', values: { Yield: '6' } },
    { id: 'crd_r3_t3', rep: 3, treatment: 'رقم C', values: { Yield: '7' } },
    { id: 'crd_r3_t4', rep: 3, treatment: 'رقم D', values: { Yield: '4' } },
  ],
};

// ================================================================
// ۲) CRD نامتعادل — بررسی درصد روغن ۴ رقم گلرنگ با تکرارهای نامساوی
// ================================================================
export const CRD_UNBALANCED_SAMPLE: SampleDataset = {
  id: 'crd_unbalanced',
  title: 'درصد روغن ارقام گلرنگ در طرح کاملاً تصادفی با تکرار نامساوی',
  cleanTitle: 'درصد روغن ۴ رقم گلرنگ (CRD نامتعادل)',
  source: 'کتاب «طرح‌های آزمایشی در علوم کشاورزی» دکتر سیدعلی پیغمبری — بخش ۳، ص ۴۳',
  description: 'مثال ۳-۲ کتاب: بررسی درصد روغن ۴ رقم گلرنگ با تکرارهای ۴، ۳، ۳، ۲. مجموع کل=۷۲، F=۳۲.۳۸**، معنی‌دار در سطح ۱٪',
  cleanDescription: 'بررسی درصد روغن ۴ رقم گلرنگ با تکرارهای نامساوی (۴، ۳، ۳، ۲). مجموع کل=۷۲، F=۳۲.۳۸**، معنی‌دار در سطح ۱٪',
  bookChapter: 'بخش سوم: طرح کاملاً تصادفی با تکرار نامساوی (ص ۴۲)',
  bookPage: 43,
  config: {
    treatments: 4,
    replications: 4,
    traits: ['OilPct'],
    traitLabels: { OilPct: 'درصد روغن دانه' },
    researchTitle: 'بررسی درصد روغن ارقام گلرنگ با تکرارهای نامساوی',
    researcherName: 'پژوهشگر نمونه',
    bookReference: 'بخش سوم، مثال ۳-۲، ص ۴۳',
  },
  data: [
    // رقم A: 4 تکرار
    { id: 'u_1', rep: 1, treatment: 'رقم A', values: { OilPct: '5' } },
    { id: 'u_2', rep: 2, treatment: 'رقم A', values: { OilPct: '6' } },
    { id: 'u_3', rep: 3, treatment: 'رقم A', values: { OilPct: '5' } },
    { id: 'u_4', rep: 4, treatment: 'رقم A', values: { OilPct: '4' } },
    // رقم B: 3 تکرار
    { id: 'u_5', rep: 1, treatment: 'رقم B', values: { OilPct: '2' } },
    { id: 'u_6', rep: 2, treatment: 'رقم B', values: { OilPct: '2' } },
    { id: 'u_7', rep: 3, treatment: 'رقم B', values: { OilPct: '2' } },
    // رقم C: 3 تکرار
    { id: 'u_8', rep: 1, treatment: 'رقم C', values: { OilPct: '9' } },
    { id: 'u_9', rep: 2, treatment: 'رقم C', values: { OilPct: '11' } },
    { id: 'u_10', rep: 3, treatment: 'رقم C', values: { OilPct: '13' } },
    // رقم D: 2 تکرار
    { id: 'u_11', rep: 1, treatment: 'رقم D', values: { OilPct: '7' } },
    { id: 'u_12', rep: 2, treatment: 'رقم D', values: { OilPct: '6' } },
  ],
};

// ================================================================
// ۳) RCBD — مقایسه عملکرد سه رقم جو دیم در سه بلوک
// ================================================================
const RCBD_SAMPLE: SampleDataset = {
  id: 'rcbd_standard',
  title: 'مقایسه عملکرد سه رقم جو دیم در طرح بلوک‌های کامل تصادفی (RCBD)',
  cleanTitle: 'مقایسه عملکرد ۳ رقم جو دیم (RCBD)',
  source: 'کتاب «طرح‌های آزمایشی در علوم کشاورزی» دکتر سیدعلی پیغمبری — بخش ۴، ص ۹۱',
  description: 'مثال ۱-۴ کتاب: عملکرد ۳ رقم جو دیم (A, B, C) در ۳ بلوک (تن در هکتار). مجموع کل=۱۹.۵، F تیمار=۳۱.۷۵** (مقدار تحلیلی دقیق)',
  cleanDescription: 'عملکرد ۳ رقم جو دیم (A, B, C) در ۳ بلوک (تن در هکتار). مجموع کل=۱۹.۵، F تیمار=۳۱.۷۵** در سطح ۱٪',
  bookChapter: 'بخش چهارم: طرح بلوک‌های کامل تصادفی (RCBD)',
  bookPage: 91,
  config: {
    treatments: 3,
    replications: 3,
    traits: ['Yield'],
    traitLabels: { Yield: 'عملکرد دانه (تن در هکتار)' },
    researchTitle: 'مقایسه عملکرد ارقام جو دیم در قالب طرح RCBD',
    researcherName: 'پژوهشگر نمونه',
    location: 'ایستگاه تحقیقات کشاورزی دیم',
    year: '۱۴۰۵',
    bookReference: 'بخش چهارم، مثال ۱-۴، ص ۹۱',
  },
  data: [
    // بلوک ۱
    { id: 'rcbd_b1_t1', rep: 1, treatment: 'رقم A', values: { Yield: '1.5' } },
    { id: 'rcbd_b1_t2', rep: 1, treatment: 'رقم B', values: { Yield: '2.0' } },
    { id: 'rcbd_b1_t3', rep: 1, treatment: 'رقم C', values: { Yield: '2.5' } },
    // بلوک ۲
    { id: 'rcbd_b2_t1', rep: 2, treatment: 'رقم A', values: { Yield: '1.8' } },
    { id: 'rcbd_b2_t2', rep: 2, treatment: 'رقم B', values: { Yield: '2.3' } },
    { id: 'rcbd_b2_t3', rep: 2, treatment: 'رقم C', values: { Yield: '3.1' } },
    // بلوک ۳
    { id: 'rcbd_b3_t1', rep: 3, treatment: 'رقم A', values: { Yield: '1.2' } },
    { id: 'rcbd_b3_t2', rep: 3, treatment: 'رقم B', values: { Yield: '2.3' } },
    { id: 'rcbd_b3_t3', rep: 3, treatment: 'رقم C', values: { Yield: '2.8' } },
  ],
};

// ================================================================
// ۳-ب) RCBD با یک داده گمشده — آزمون فرمول یتس
// ================================================================
export const RCBD_MISSING_SAMPLE: SampleDataset = {
  id: 'rcbd_missing',
  title: 'طرح بلوک کامل تصادفی با یک مشاهده گمشده (برآورد یتس)',
  cleanTitle: 'عملکرد ارقام جو دیم با یک داده گمشده (یتس)',
  source: 'کتاب «طرح‌های آزمایشی در علوم کشاورزی» دکتر سیدعلی پیغمبری — بخش ۴-۵، ص ۹۳–۹۴',
  description: 'بخش ۴-۵ کتاب: بررسی برآورد تک‌داده گمشده در طرح RCBD با فرمول یتس و کسر ۱ درجه آزادی از خطا و کل',
  cleanDescription: 'مثال کاربردی برآورد تک‌مشاهده از دست رفته در طرح RCBD با فرمول یتس و اصلاح درجات آزادی خطا',
  bookChapter: 'بخش چهارم: برآورد داده گمشده در RCBD (ص ۹۳)',
  bookPage: 93,
  config: {
    treatments: 3,
    replications: 3,
    traits: ['Yield'],
    traitLabels: { Yield: 'عملکرد دانه (تن در هکتار)' },
    researchTitle: 'برآورد داده گمشده در طرح بلوک کامل تصادفی',
    researcherName: 'پژوهشگر نمونه',
    bookReference: 'بخش چهارم، بخش ۴-۵، ص ۹۳',
  },
  data: [
    { id: 'rcbdm_b1_t1', rep: 1, treatment: 'رقم A', values: { Yield: '1.5' } },
    { id: 'rcbdm_b1_t2', rep: 1, treatment: 'رقم B', values: { Yield: '2.0' } },
    { id: 'rcbdm_b1_t3', rep: 1, treatment: 'رقم C', values: { Yield: '2.5' } },
    { id: 'rcbdm_b2_t1', rep: 2, treatment: 'رقم A', values: { Yield: '1.8' } },
    { id: 'rcbdm_b2_t2', rep: 2, treatment: 'رقم B', values: { Yield: '' } }, // داده گمشده
    { id: 'rcbdm_b2_t3', rep: 2, treatment: 'رقم C', values: { Yield: '3.1' } },
    { id: 'rcbdm_b3_t1', rep: 3, treatment: 'رقم A', values: { Yield: '1.2' } },
    { id: 'rcbdm_b3_t2', rep: 3, treatment: 'رقم B', values: { Yield: '2.3' } },
    { id: 'rcbdm_b3_t3', rep: 3, treatment: 'رقم C', values: { Yield: '2.8' } },
  ],
};

// ================================================================
// ۴) LSD — مقایسه چهار رقم گندم در طرح مربع لاتین ۴×۴
// ================================================================
const LSD_SAMPLE: SampleDataset = {
  id: 'lsd_standard',
  title: 'مقایسه چهار رقم گندم در طرح مربع لاتین ۴×۴',
  cleanTitle: 'مقایسه ۴ رقم گندم در مربع لاتین ۴×۴',
  source: 'کتاب «طرح‌های آزمایشی در علوم کشاورزی» دکتر سیدعلی پیغمبری — بخش ۵، ص ۱۳۰',
  description: 'مثال ۱-۵ کتاب: ۴ رقم گندم در ۴ ردیف و ۴ ستون. کنترل دوجهته ناهمگنی خاک. F تیمار=۵۸.۴۷**، CV=۶.۴۲٪',
  cleanDescription: 'مقایسه ۴ رقم گندم در ۴ ردیف و ۴ ستون با کنترل دوجهته ناهمگنی خاک. F تیمار=۵۸.۰۳**، CV=۶.۴۲٪',
  bookChapter: 'بخش پنجم: طرح مربع لاتین (Latin Square Design)',
  bookPage: 130,
  config: {
    treatments: 4,
    replications: 4,
    traits: ['Yield'],
    traitLabels: { Yield: 'عملکرد (کیلوگرم در کرت)' },
    researchTitle: 'مقایسه عملکرد ارقام گندم در طرح مربع لاتین ۴×۴',
    researcherName: 'پژوهشگر نمونه',
    location: 'اراضی کشاورزی با شیب دوطرفه',
    year: '۱۴۰۵',
    bookReference: 'بخش پنجم، مثال ۱-۵، ص ۱۳۰',
  },
  data: [
    // ردیف ۱
    { id: 'lsd_r1_c1', rep: 1, row: 1, col: 1, treatment: 'رقم C', values: { Yield: '10.5' } },
    { id: 'lsd_r1_c2', rep: 1, row: 1, col: 2, treatment: 'رقم D', values: { Yield: '7.7' } },
    { id: 'lsd_r1_c3', rep: 1, row: 1, col: 3, treatment: 'رقم B', values: { Yield: '12.0' } },
    { id: 'lsd_r1_c4', rep: 1, row: 1, col: 4, treatment: 'رقم A', values: { Yield: '13.2' } },
    // ردیف ۲
    { id: 'lsd_r2_c1', rep: 2, row: 2, col: 1, treatment: 'رقم B', values: { Yield: '11.1' } },
    { id: 'lsd_r2_c2', rep: 2, row: 2, col: 2, treatment: 'رقم A', values: { Yield: '12.0' } },
    { id: 'lsd_r2_c3', rep: 2, row: 2, col: 3, treatment: 'رقم C', values: { Yield: '10.3' } },
    { id: 'lsd_r2_c4', rep: 2, row: 2, col: 4, treatment: 'رقم D', values: { Yield: '7.5' } },
    // ردیف ۳
    { id: 'lsd_r3_c1', rep: 3, row: 3, col: 1, treatment: 'رقم D', values: { Yield: '5.8' } },
    { id: 'lsd_r3_c2', rep: 3, row: 3, col: 2, treatment: 'رقم C', values: { Yield: '12.2' } },
    { id: 'lsd_r3_c3', rep: 3, row: 3, col: 3, treatment: 'رقم A', values: { Yield: '11.2' } },
    { id: 'lsd_r3_c4', rep: 3, row: 3, col: 4, treatment: 'رقم B', values: { Yield: '13.7' } },
    // ردیف ۴
    { id: 'lsd_r4_c1', rep: 4, row: 4, col: 1, treatment: 'رقم A', values: { Yield: '11.6' } },
    { id: 'lsd_r4_c2', rep: 4, row: 4, col: 2, treatment: 'رقم B', values: { Yield: '12.3' } },
    { id: 'lsd_r4_c3', rep: 4, row: 4, col: 3, treatment: 'رقم D', values: { Yield: '5.9' } },
    { id: 'lsd_r4_c4', rep: 4, row: 4, col: 4, treatment: 'رقم C', values: { Yield: '10.2' } },
  ],
};

// ================================================================
// ۵) FACTORIAL — آزمایش فاکتوریل ۲×۲ نیتروژن و عمق شخم
// ================================================================
const FACTORIAL_SAMPLE: SampleDataset = {
  id: 'factorial_2x2',
  title: 'آزمایش فاکتوریل ۲×۲ نیتروژن و عمق شخم پاییزه بر چغندرقند',
  cleanTitle: 'آزمایش فاکتوریل ۲×۲ نیتروژن و عمق شخم بر چغندرقند',
  source: 'کتاب «طرح‌های آزمایشی در علوم کشاورزی» دکتر سیدعلی پیغمبری — بخش ۸، ص ۲۰۹',
  description: 'مثال ۲-۸ کتاب: عامل نیتروژن A (۰ و ۱۰۰ کیلوگرم در هکتار) و عمق شخم B (۱۵ و ۲۵ سانتی‌متر) با ۴ تکرار بر عملکرد ریشه چغندرقند (تن در هکتار)',
  cleanDescription: 'بررسی عامل نیتروژن A (۰ و ۱۰۰ کیلوگرم در هکتار) و عمق شخم B (۱۵ و ۲۵ سانتی‌متر) با ۴ تکرار بر عملکرد ریشه چغندرقند',
  bookChapter: 'بخش هشتم: آزمایش‌های فاکتوریل (Factorial Experiments)',
  bookPage: 209,
  config: {
    treatments: 4,
    replications: 4,
    traits: ['RootYield'],
    traitLabels: { RootYield: 'عملکرد ریشه چغندرقند (تن در هکتار)' },
    factors: {
      factorA: 2,
      factorB: 2,
      labelA: 'عامل نیتروژن (۰ و ۱۰۰ کیلوگرم در هکتار)',
      labelB: 'عمق شخم پاییزه (۱۵ و ۲۵ سانتی‌متر)',
      baseDesign: 'CRD',
    },
    researchTitle: 'اثر متقابل سطوح نیتروژن و عمق شخم بر عملکرد چغندرقند',
    researcherName: 'پژوهشگر نمونه',
    year: '۱۴۰۵',
    bookReference: 'بخش هشتم، مثال ۲-۸، ص ۲۰۹',
  },
  data: [
    // تکرار ۱
    { id: 'fac_r1_1', rep: 1, treatment: 'a0b0 (1)', factorA: 1, factorB: 1, values: { RootYield: '47.2' } },
    { id: 'fac_r1_2', rep: 1, treatment: 'a1b0 (a)', factorA: 2, factorB: 1, values: { RootYield: '52.5' } },
    { id: 'fac_r1_3', rep: 1, treatment: 'a0b1 (b)', factorA: 1, factorB: 2, values: { RootYield: '47.7' } },
    { id: 'fac_r1_4', rep: 1, treatment: 'a1b1 (ab)', factorA: 2, factorB: 2, values: { RootYield: '56.2' } },
    // تکرار ۲
    { id: 'fac_r2_1', rep: 2, treatment: 'a0b0 (1)', factorA: 1, factorB: 1, values: { RootYield: '42.8' } },
    { id: 'fac_r2_2', rep: 2, treatment: 'a1b0 (a)', factorA: 2, factorB: 1, values: { RootYield: '54.0' } },
    { id: 'fac_r2_3', rep: 2, treatment: 'a0b1 (b)', factorA: 1, factorB: 2, values: { RootYield: '53.9' } },
    { id: 'fac_r2_4', rep: 2, treatment: 'a1b1 (ab)', factorA: 2, factorB: 2, values: { RootYield: '55.4' } },
    // تکرار ۳
    { id: 'fac_r3_1', rep: 3, treatment: 'a0b0 (1)', factorA: 1, factorB: 1, values: { RootYield: '48.2' } },
    { id: 'fac_r3_2', rep: 3, treatment: 'a1b0 (a)', factorA: 2, factorB: 1, values: { RootYield: '51.3' } },
    { id: 'fac_r3_3', rep: 3, treatment: 'a0b1 (b)', factorA: 1, factorB: 2, values: { RootYield: '45.1' } },
    { id: 'fac_r3_4', rep: 3, treatment: 'a1b1 (ab)', factorA: 2, factorB: 2, values: { RootYield: '56.3' } },
    // تکرار ۴
    { id: 'fac_r4_1', rep: 4, treatment: 'a0b0 (1)', factorA: 1, factorB: 1, values: { RootYield: '45.2' } },
    { id: 'fac_r4_2', rep: 4, treatment: 'a1b0 (a)', factorA: 2, factorB: 1, values: { RootYield: '56.5' } },
    { id: 'fac_r4_3', rep: 4, treatment: 'a0b1 (b)', factorA: 1, factorB: 2, values: { RootYield: '43.4' } },
    { id: 'fac_r4_4', rep: 4, treatment: 'a1b1 (ab)', factorA: 2, factorB: 2, values: { RootYield: '57.3' } },
  ],
};

// ================================================================
// ۶) SPLIT_PLOT — طرح کرت‌های خردشده (تاریخ کاشت و رقم)
// ================================================================
const SPLIT_PLOT_SAMPLE: SampleDataset = {
  id: 'split_plot_3x2',
  title: 'آزمایش کرت‌های خردشده (Split-Plot) تاریخ کاشت و رقم در ۳ بلوک',
  cleanTitle: 'آزمایش کرت‌های خردشده (تاریخ کاشت × رقم)',
  source: 'کتاب «طرح‌های آزمایشی در علوم کشاورزی» دکتر سیدعلی پیغمبری — بخش ۱۱، ص ۳۱۸',
  description: 'مثال ۱-۱۱ کتاب: عامل اصلی تاریخ کاشت (A) در ۳ سطح، عامل فرعی رقم (B) در ۲ سطح، ۳ بلوک. F عامل اصلی=۸۵.۲۳**، F عامل فرعی=۴۸۰.۵۷**، F اثر متقابل=۲۸.۰۰**',
  cleanDescription: 'عامل اصلی تاریخ کاشت (A) در ۳ سطح و عامل فرعی رقم (B) در ۲ سطح در ۳ بلوک. F عامل اصلی=۸۵.۲۳**، عامل فرعی=۴۸۰.۵۷**، اثر متقابل=۲۸.۰۰**',
  bookChapter: 'بخش یازدهم: طرح کرت‌های خردشده (Split Plot Design)',
  bookPage: 318,
  config: {
    treatments: 6,
    replications: 3,
    traits: ['Yield'],
    traitLabels: { Yield: 'عملکرد (تن در هکتار)' },
    plots: {
      mainPlots: 3,
      subPlots: 2,
      labelMain: 'عامل اصلی تاریخ کاشت A (۳ تاریخ)',
      labelSub: 'عامل فرعی رقم B (۲ رقم)',
    },
    researchTitle: 'اثر تاریخ کاشت و رقم در قالب طرح کرت‌های خردشده بر پایه RCBD',
    researcherName: 'پژوهشگر نمونه',
    year: '۱۴۰۵',
    bookReference: 'بخش یازدهم، مثال ۱-۱۱، ص ۳۱۸',
  },
  data: [
    // بلوک ۱
    { id: 'sp_b1_a1b1', rep: 1, treatment: 'a1b1', factorA: 1, factorB: 1, values: { Yield: '10' } },
    { id: 'sp_b1_a1b2', rep: 1, treatment: 'a1b2', factorA: 1, factorB: 2, values: { Yield: '18' } },
    { id: 'sp_b1_a2b1', rep: 1, treatment: 'a2b1', factorA: 2, factorB: 1, values: { Yield: '15' } },
    { id: 'sp_b1_a2b2', rep: 1, treatment: 'a2b2', factorA: 2, factorB: 2, values: { Yield: '22' } },
    { id: 'sp_b1_a3b1', rep: 1, treatment: 'a3b1', factorA: 3, factorB: 1, values: { Yield: '12' } },
    { id: 'sp_b1_a3b2', rep: 1, treatment: 'a3b2', factorA: 3, factorB: 2, values: { Yield: '14' } },
    // بلوک ۲
    { id: 'sp_b2_a1b1', rep: 2, treatment: 'a1b1', factorA: 1, factorB: 1, values: { Yield: '12' } },
    { id: 'sp_b2_a1b2', rep: 2, treatment: 'a1b2', factorA: 1, factorB: 2, values: { Yield: '20' } },
    { id: 'sp_b2_a2b1', rep: 2, treatment: 'a2b1', factorA: 2, factorB: 1, values: { Yield: '16' } },
    { id: 'sp_b2_a2b2', rep: 2, treatment: 'a2b2', factorA: 2, factorB: 2, values: { Yield: '24' } },
    { id: 'sp_b2_a3b1', rep: 2, treatment: 'a3b1', factorA: 3, factorB: 1, values: { Yield: '11' } },
    { id: 'sp_b2_a3b2', rep: 2, treatment: 'a3b2', factorA: 3, factorB: 2, values: { Yield: '15' } },
    // بلوک ۳
    { id: 'sp_b3_a1b1', rep: 3, treatment: 'a1b1', factorA: 1, factorB: 1, values: { Yield: '11' } },
    { id: 'sp_b3_a1b2', rep: 3, treatment: 'a1b2', factorA: 1, factorB: 2, values: { Yield: '19' } },
    { id: 'sp_b3_a2b1', rep: 3, treatment: 'a2b1', factorA: 2, factorB: 1, values: { Yield: '14' } },
    { id: 'sp_b3_a2b2', rep: 3, treatment: 'a2b2', factorA: 2, factorB: 2, values: { Yield: '23' } },
    { id: 'sp_b3_a3b1', rep: 3, treatment: 'a3b1', factorA: 3, factorB: 1, values: { Yield: '10' } },
    { id: 'sp_b3_a3b2', rep: 3, treatment: 'a3b2', factorA: 3, factorB: 2, values: { Yield: '14' } },
  ],
};

// ================================================================
// ۲-ب) CRD چندمشاهده‌ای (Subsampling) — مثال ۳-۳ کتاب (ص ۴۷–۴۸، جدول ۸-۳ و ۹-۳)
// ================================================================
export const CRD_SUBSAMPLING_SAMPLE: SampleDataset = {
  id: 'crd_subsampling',
  title: 'مقایسه سه نوع مایه پنیر در طرح کاملاً تصادفی چندمشاهده‌ای (۲ نمونه در هر واحد)',
  cleanTitle: 'مقایسه ۳ مایه پنیر (CRD چندمشاهده‌ای s=2)',
  source: 'کتاب «طرح‌های آزمایشی در علوم کشاورزی» دکتر سیدعلی پیغمبری — بخش ۳-۹، ص ۴۷–۴۸',
  description: 'مثال ۳-۳ کتاب (جدول ۸-۳ و ۹-۳): ۳ مایه پنیر (A, B, C) در ۲ تکرار و ۲ نمونه فرعی (کارشناس) در هر واحد. SS_t=41.17، SS_E=4.50، SS_ES=2.00، F تیمار=13.72*',
  cleanDescription: '۳ تیمار در ۲ تکرار با ۲ نمونه فرعی در هر واحد آزمایشی (تجزیه خطای آزمایشی و خطای نمونه‌برداری)',
  bookChapter: 'بخش ۳-۹: طرح کاملاً تصادفی با بیش از یک مشاهده در هر واحد آزمایشی (ص ۴۶)',
  bookPage: 47,
  config: {
    treatments: 3,
    replications: 2,
    samplesPerUnit: 2,
    traits: ['Score'],
    traitLabels: { Score: 'نمره کیفیت پنیر (کارشناس)' },
    researchTitle: 'مقایسه سه نوع مایه پنیر با نمونه‌برداری درون واحد آزمایشی',
    researcherName: 'پژوهشگر نمونه',
    bookReference: 'بخش ۳-۹، مثال ۳-۳، ص ۴۷',
  },
  data: [
    // مایه A
    { id: 'cs_1', rep: 1, sample: 1, treatment: 'مایه A', values: { Score: '2' } },
    { id: 'cs_2', rep: 1, sample: 2, treatment: 'مایه A', values: { Score: '3' } },
    { id: 'cs_3', rep: 2, sample: 1, treatment: 'مایه A', values: { Score: '3' } },
    { id: 'cs_4', rep: 2, sample: 2, treatment: 'مایه A', values: { Score: '3' } },
    // مایه B
    { id: 'cs_5', rep: 1, sample: 1, treatment: 'مایه B', values: { Score: '5' } },
    { id: 'cs_6', rep: 1, sample: 2, treatment: 'مایه B', values: { Score: '6' } },
    { id: 'cs_7', rep: 2, sample: 1, treatment: 'مایه B', values: { Score: '4' } },
    { id: 'cs_8', rep: 2, sample: 2, treatment: 'مایه B', values: { Score: '3' } },
    // مایه C
    { id: 'cs_9', rep: 1, sample: 1, treatment: 'مایه C', values: { Score: '7' } },
    { id: 'cs_10', rep: 1, sample: 2, treatment: 'مایه C', values: { Score: '7' } },
    { id: 'cs_11', rep: 2, sample: 1, treatment: 'مایه C', values: { Score: '7' } },
    { id: 'cs_12', rep: 2, sample: 2, treatment: 'مایه C', values: { Score: '8' } },
  ],
};

// ================================================================
// ۳-ج) RCBD چندمشاهده‌ای (Subsampling) — تمرین ۱۲-۴ کتاب (ص ۱۱۰)
// ================================================================
export const RCBD_SUBSAMPLING_SAMPLE: SampleDataset = {
  id: 'rcbd_subsampling',
  title: 'اثر مکمل‌های جیره غذایی بر اضافه وزن بره در RCBD چندمشاهده‌ای (۳ بره در هر واحد)',
  cleanTitle: 'مکمل جیره بره (RCBD چندمشاهده‌ای s=3)',
  source: 'کتاب «طرح‌های آزمایشی در علوم کشاورزی» دکتر سیدعلی پیغمبری — بخش ۴، تمرین ۱۲-۴، ص ۱۱۰',
  description: 'تمرین ۱۲-۴ کتاب: ۴ جیره غذایی (ذرت، جو و ذرت، جو، جیره پایه) در ۳ بلوک (دوره اجرا) و ۳ بره (نمونه فرعی) در هر واحد آزمایشی (۳۶ مشاهده)',
  cleanDescription: '۴ جیره غذایی در ۳ بلوک با ۳ نمونه فرعی (بره) در هر واحد آزمایشی — تفکیک خطای آزمایشی و خطای نمونه‌برداری',
  bookChapter: 'بخش ۴-۷ و ۴-۸: طرح بلوک کامل تصادفی چندمشاهده‌ای (ص ۱۰۰ و ۱۱۰)',
  bookPage: 110,
  config: {
    treatments: 4,
    replications: 3,
    samplesPerUnit: 3,
    traits: ['WeightGain'],
    traitLabels: { WeightGain: 'اضافه وزن بره (کیلوگرم)' },
    researchTitle: 'اثر مکمل‌های ذرت و جو بر اضافه وزن بره در RCBD چندمشاهده‌ای',
    researcherName: 'پژوهشگر نمونه',
    bookReference: 'بخش ۴، تمرین ۱۲-۴، ص ۱۱۰',
  },
  data: [
    // بلوک ۱
    { id: 'rs_1', rep: 1, sample: 1, treatment: 'A (ذرت)', values: { WeightGain: '25' } },
    { id: 'rs_2', rep: 1, sample: 2, treatment: 'A (ذرت)', values: { WeightGain: '24' } },
    { id: 'rs_3', rep: 1, sample: 3, treatment: 'A (ذرت)', values: { WeightGain: '26' } },
    { id: 'rs_4', rep: 1, sample: 1, treatment: 'B (جو و ذرت)', values: { WeightGain: '27' } },
    { id: 'rs_5', rep: 1, sample: 2, treatment: 'B (جو و ذرت)', values: { WeightGain: '26' } },
    { id: 'rs_6', rep: 1, sample: 3, treatment: 'B (جو و ذرت)', values: { WeightGain: '26' } },
    { id: 'rs_7', rep: 1, sample: 1, treatment: 'C (جو)', values: { WeightGain: '18' } },
    { id: 'rs_8', rep: 1, sample: 2, treatment: 'C (جو)', values: { WeightGain: '19' } },
    { id: 'rs_9', rep: 1, sample: 3, treatment: 'C (جو)', values: { WeightGain: '20' } },
    { id: 'rs_10', rep: 1, sample: 1, treatment: 'D (جیره پایه - شاهد)', values: { WeightGain: '20' } },
    { id: 'rs_11', rep: 1, sample: 2, treatment: 'D (جیره پایه - شاهد)', values: { WeightGain: '19' } },
    { id: 'rs_12', rep: 1, sample: 3, treatment: 'D (جیره پایه - شاهد)', values: { WeightGain: '20' } },
    // بلوک ۲
    { id: 'rs_13', rep: 2, sample: 1, treatment: 'A (ذرت)', values: { WeightGain: '22' } },
    { id: 'rs_14', rep: 2, sample: 2, treatment: 'A (ذرت)', values: { WeightGain: '21' } },
    { id: 'rs_15', rep: 2, sample: 3, treatment: 'A (ذرت)', values: { WeightGain: '23' } },
    { id: 'rs_16', rep: 2, sample: 1, treatment: 'B (جو و ذرت)', values: { WeightGain: '24' } },
    { id: 'rs_17', rep: 2, sample: 2, treatment: 'B (جو و ذرت)', values: { WeightGain: '23' } },
    { id: 'rs_18', rep: 2, sample: 3, treatment: 'B (جو و ذرت)', values: { WeightGain: '22' } },
    { id: 'rs_19', rep: 2, sample: 1, treatment: 'C (جو)', values: { WeightGain: '16' } },
    { id: 'rs_20', rep: 2, sample: 2, treatment: 'C (جو)', values: { WeightGain: '14' } },
    { id: 'rs_21', rep: 2, sample: 3, treatment: 'C (جو)', values: { WeightGain: '15' } },
    { id: 'rs_22', rep: 2, sample: 1, treatment: 'D (جیره پایه - شاهد)', values: { WeightGain: '18' } },
    { id: 'rs_23', rep: 2, sample: 2, treatment: 'D (جیره پایه - شاهد)', values: { WeightGain: '19' } },
    { id: 'rs_24', rep: 2, sample: 3, treatment: 'D (جیره پایه - شاهد)', values: { WeightGain: '18' } },
    // بلوک ۳
    { id: 'rs_25', rep: 3, sample: 1, treatment: 'A (ذرت)', values: { WeightGain: '23' } },
    { id: 'rs_26', rep: 3, sample: 2, treatment: 'A (ذرت)', values: { WeightGain: '21' } },
    { id: 'rs_27', rep: 3, sample: 3, treatment: 'A (ذرت)', values: { WeightGain: '21' } },
    { id: 'rs_28', rep: 3, sample: 1, treatment: 'B (جو و ذرت)', values: { WeightGain: '22' } },
    { id: 'rs_29', rep: 3, sample: 2, treatment: 'B (جو و ذرت)', values: { WeightGain: '23' } },
    { id: 'rs_30', rep: 3, sample: 3, treatment: 'B (جو و ذرت)', values: { WeightGain: '23' } },
    { id: 'rs_31', rep: 3, sample: 1, treatment: 'C (جو)', values: { WeightGain: '15' } },
    { id: 'rs_32', rep: 3, sample: 2, treatment: 'C (جو)', values: { WeightGain: '14' } },
    { id: 'rs_33', rep: 3, sample: 3, treatment: 'C (جو)', values: { WeightGain: '14' } },
    { id: 'rs_34', rep: 3, sample: 1, treatment: 'D (جیره پایه - شاهد)', values: { WeightGain: '18' } },
    { id: 'rs_35', rep: 3, sample: 2, treatment: 'D (جیره پایه - شاهد)', values: { WeightGain: '18' } },
    { id: 'rs_36', rep: 3, sample: 3, treatment: 'D (جیره پایه - شاهد)', values: { WeightGain: '18' } },
  ],
};

export const SAMPLE_DATA: Record<string, SampleDataset> = {
  CRD: CRD_SAMPLE,
  RCBD: RCBD_SAMPLE,
  LSD: LSD_SAMPLE,
  FACTORIAL: FACTORIAL_SAMPLE,
  SPLIT_PLOT: SPLIT_PLOT_SAMPLE,
};

export function getSampleData(designType: DesignType): SampleDataset | null {
  return SAMPLE_DATA[designType] ?? null;
}

export function getSampleDatasetsForDesign(designType: DesignType): SampleDataset[] {
  if (designType === 'CRD') return [CRD_SAMPLE, CRD_UNBALANCED_SAMPLE, CRD_SUBSAMPLING_SAMPLE];
  if (designType === 'RCBD') return [RCBD_SAMPLE, RCBD_MISSING_SAMPLE, RCBD_SUBSAMPLING_SAMPLE];
  const primary = SAMPLE_DATA[designType];
  return primary ? [primary] : [];
}
