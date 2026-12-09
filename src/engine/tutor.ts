/**
 * tutor.ts — لایهٔ آموزشی محلی (rule-based، بدون AI)
 * از نتیجهٔ تحلیل، یک گزارش آموزشی فارسی می‌سازد: چرا این طرح، مدل،
 * جای‌گذاری فرمول با اعداد واقعی، تفسیر، هشدار و گام بعدی.
 * همهٔ اعداد مستقیماً از خروجی StatsEngine می‌آیند تا متن و محاسبه هم‌خوان بمانند.
 */
import type {
  AnalysisResult, ExperimentalConfig, DesignType, ComparisonMethod, TraitStats, AnovaResult, BartlettResult,
} from '../types/index.js';

export type BlockKind = 'text' | 'why' | 'model' | 'formula' | 'result' | 'interpret' | 'warning' | 'next';

export interface TutorBlock {
  kind: BlockKind;
  title?: string;
  text: string;
}

export interface TutorSection {
  id: string;
  title: string;
  blocks: TutorBlock[];
}

export interface TutorReport {
  title: string;
  subtitle: string;
  sections: TutorSection[];
  plainText: string;
}

const DESIGN_LABEL: Record<DesignType, string> = {
  CRD: 'طرح کاملاً تصادفی (CRD)',
  RCBD: 'طرح بلوک‌های کامل تصادفی (RCBD)',
  LSD: 'طرح مربع لاتین (LSD)',
  FACTORIAL: 'طرح فاکتوریل',
  SPLIT_PLOT: 'طرح کرت‌های خردشده (Split-Plot)',
};

export const BOOK_REFERENCE: Record<DesignType, { chapter: string; pages: string; examples: string }> = {
  CRD: {
    chapter: 'بخش سوم: طرح کاملاً تصادفی (CRD)',
    pages: 'ص ۲۷ تا ۶۵',
    examples: 'مثال ۱-۳ (ارقام گندم، ص ۳۲) و مثال ۳-۲ (گلرنگ نامتعادل، ص ۴۳)',
  },
  RCBD: {
    chapter: 'بخش چهارم: طرح بلوک‌های کامل تصادفی (RCBD)',
    pages: 'ص ۸۷ تا ۱۱۵',
    examples: 'مثال ۱-۴ (ارقام جو دیم، ص ۹۱) و مثال ۲-۴ (داده گمشده یتس، ص ۹۴)',
  },
  LSD: {
    chapter: 'بخش پنجم: طرح مربع لاتین (LSD)',
    pages: 'ص ۱۲۵ تا ۱۵۵',
    examples: 'مثال ۱-۵ (مربع لاتین ۴×۴ ارقام گندم، ص ۱۳۰)',
  },
  FACTORIAL: {
    chapter: 'بخش هشتم: آزمایش‌های فاکتوریل',
    pages: 'ص ۱۹۹ تا ۲۴۵',
    examples: 'مثال ۲-۸ (فاکتوریل ۲×۲ نیتروژن و عمق شخم بر چغندرقند، ص ۲۰۹)',
  },
  SPLIT_PLOT: {
    chapter: 'بخش یازدهم: طرح کرت‌های خردشده (Split-Plot)',
    pages: 'ص ۳۱۳ تا ۳۳۸',
    examples: 'مثال ۱-۱۱ (تاریخ کاشت و رقم در ۳ تکرار، ص ۳۱۸)',
  },
};

const METHOD_LABEL: Record<ComparisonMethod, string> = {
  DUNCAN: 'آزمون چنددامنه‌ای دانکن',
  TUKEY: 'آزمون Tukey HSD',
  LSD: 'آزمون LSD (کمترین تفاوت معنی‌دار)',
  DUNNETT: 'آزمون دانت (Dunnett) — مقایسه با شاهد',
  SNK: 'آزمون استیودنت-نیومن-کولز (SNK)',
};

const DESIGN_WHY: Record<DesignType, string> = {
  CRD: 'وقتی واحدهای آزمایشی همگن‌اند (گلخانه، آزمایشگاه، ظرف کشت) و کنترل کامل روی شرایط دارید. تیمارها کاملاً تصادفی به واحدها داده می‌شوند و تنها منبع تغییرات، تیمار و خطای تصادفی است.',
  RCBD: 'وقتی می‌دانید یک عامل محیطی (شیب زمین، حاصلخیزی، نور) در مزرعه روند دارد. هر تکرار یک «بلوک» همگن است و همهٔ تیمارها یک بار در هر بلوک قرار می‌گیرند؛ این کار بخشی از تغییرات را از خطا خارج می‌کند و آزمون را حساس‌تر می‌سازد.',
  LSD: 'وقتی دو جهت تغییرات محیطی دارید (مثلاً شیب در دو جهت عمود بر هم) و تعداد تیمارها برابر تعداد ردیف و ستون است. هر تیمار در هر ردیف و هر ستون فقط یک بار ظاهر می‌شود.',
  FACTORIAL: 'وقتی می‌خواهید اثر دو یا چند عامل و — مهم‌تر از آن — «اثر متقابل» آن‌ها را بسنجید. اگر اثر متقابل معنی‌دار باشد، تفسیر اثر اصلی به‌تنهایی گمراه‌کننده است.',
  SPLIT_PLOT: 'وقتی برخی عوامل به کرت بزرگ نیاز دارند (شخم، آبیاری، تراکم) و برخی در کرت کوچک قابل اعمال‌اند (رقم، کود). عامل کرت اصلی با خطای بزرگ‌تر و عامل کرت فرعی با دقت بیشتر آزمون می‌شود — به همین دلیل دو ردیف خطا داریم.',
};

const MODEL: Record<DesignType, string> = {
  CRD: 'Y_ij = μ + τ_i + ε_ij',
  RCBD: 'Y_ij = μ + τ_i + β_j + ε_ij',
  LSD: 'Y_ijk = μ + τ_i + ρ_j + κ_k + ε_ijk',
  FACTORIAL: 'Y_ijk = μ + A_i + B_j + (A×B)_ij + β_k + ε_ijk',
  SPLIT_PLOT: 'Y_ijk = μ + ρ_k + A_i + (ρ×A)_ik + B_j + (A×B)_ij + ε_ijk',
};

const METHOD_NOTE: Record<ComparisonMethod, string> = {
  DUNCAN: 'دانکن یک آزمون چنددامنه‌ای است: معیار معنی‌داری با فاصله رتبه‌ای تیمارها تغییر می‌کند.',
  TUKEY: 'Tukey HSD نرخ خطای خانواده‌ای را دقیقاً روی سطح ۵٪ نگه می‌دارد.',
  LSD: 'LSD ساده‌ترین آزمون است و هر مقایسه را جداگانه با t بررسی می‌کند.',
  DUNNETT: 'آزمون دانت منحصراً برای مقایسه تمام تیمارها در برابر تیمار کنترل (شاهد) استفاده می‌شود.',
  SNK: 'آزمون استیودنت-نیومن-کولز (SNK) مانند دانکن دامنه‌ای عمل می‌کند ولی نرخ خطا را ثابت نگه می‌دارد.',
};

const fmt = (v: number, d = 4) => (Number.isFinite(v) ? v.toFixed(d) : '—');
const pText = (p: number) => (p < 0.0001 ? 'کمتر از ۰٫۰۰۰۱' : fmt(p, 4));

function designModel(design: DesignType, cfg: ExperimentalConfig): string {
  const s = Math.max(1, cfg.samplesPerUnit ?? 1);
  if (design === 'CRD' && s > 1) return 'Y_ijk = μ + τ_i + ε_ij + δ_ijk  (ε: خطای آزمایشی، δ: خطای نمونه‌برداری)';
  if (design === 'RCBD' && s > 1) return 'Y_ijk = μ + τ_i + β_j + ε_ij + δ_ijk  (ε: خطای آزمایشی، δ: خطای نمونه‌برداری)';
  if (design === 'LSD' && s > 1) return 'Y_ijkl = μ + τ_i + ρ_j + κ_k + ε_ijk + δ_ijkl  (ε: خطای آزمایشی، δ: خطای نمونه‌برداری)';
  if (design === 'FACTORIAL' && cfg.factors?.baseDesign === 'CRD') return 'Y_ijk = μ + A_i + B_j + (A×B)_ij + ε_ijk  (پایه CRD)';
  return MODEL[design] ?? '';
}

function designDf(design: DesignType, cfg: ExperimentalConfig): string {
  const t = cfg.treatments, r = cfg.replications;
  const s = Math.max(1, cfg.samplesPerUnit ?? 1);
  const a = cfg.factors?.factorA ?? cfg.plots?.mainPlots ?? 0;
  const b = cfg.factors?.factorB ?? cfg.plots?.subPlots ?? 0;
  switch (design) {
    case 'CRD': return s > 1
      ? `تیمار: t−1 = ${t - 1} · خطای آزمایشی: t(r−1) = ${t * (r - 1)} · خطای نمونه‌برداری: tr(s−1) = ${t * r * (s - 1)} · کل: trs−1 = ${t * r * s - 1}`
      : `تیمار: t−1 = ${t - 1} · خطا: N−t = ${t * r - t} · کل: N−1 = ${t * r - 1}`;
    case 'RCBD': return s > 1
      ? `بلوک: r−1 = ${r - 1} · تیمار: t−1 = ${t - 1} · خطای آزمایشی: (t−1)(r−1) = ${(t - 1) * (r - 1)} · خطای نمونه‌برداری: tr(s−1) = ${t * r * (s - 1)}`
      : `تیمار: t−1 = ${t - 1} · بلوک: r−1 = ${r - 1} · خطا: (t−1)(r−1) = ${(t - 1) * (r - 1)}`;
    case 'LSD': return s > 1
      ? `تیمار/ردیف/ستون: t−1 = ${t - 1} · خطای آزمایشی: (t−1)(t−2) = ${(t - 1) * (t - 2)} · خطای نمونه‌برداری: t²(s−1) = ${t * t * (s - 1)}`
      : `تیمار/ردیف/ستون: t−1 = ${t - 1} · خطا: (t−1)(t−2) = ${(t - 1) * (t - 2)}`;
    case 'FACTORIAL': return cfg.factors?.baseDesign === 'CRD'
      ? `A: a−1 = ${a - 1} · B: b−1 = ${b - 1} · A×B: (a−1)(b−1) = ${(a - 1) * (b - 1)} · خطا (CRD): ab(r−1) = ${a * b * (r - 1)}`
      : `تکرار: r−1 = ${r - 1} · A: a−1 = ${a - 1} · B: b−1 = ${b - 1} · A×B: (a−1)(b−1) = ${(a - 1) * (b - 1)} · خطا (RCBD): (ab−1)(r−1) = ${(a * b - 1) * (r - 1)}`;
    case 'SPLIT_PLOT': return `A: a−1 = ${a - 1} · خطای الف: (r−1)(a−1) = ${(r - 1) * (a - 1)} · B: b−1 = ${b - 1} · A×B: (a−1)(b−1) = ${(a - 1) * (b - 1)} · خطای ب: a(r−1)(b−1) = ${a * (r - 1) * (b - 1)}`;
    default: return '';
  }
}

/** هشدارهای rule-based: محلی و بدون سرویس بیرونی */
function traitWarnings(
  stats: TraitStats,
  anova: AnovaResult | undefined,
  cfg: ExperimentalConfig,
  bartlett?: BartlettResult,
): string[] {
  const out: string[] = [];
  if (stats.cv >= 30) out.push(`ضریب تغییرات ${fmt(stats.cv, 2)}٪ بالاست؛ پراکندگی زیاد است و ممکن است اثر تیمار در نویز گم شود. شرایط اجرای آزمایش را بازبینی کنید.`);
  else if (stats.cv >= 20) out.push(`ضریب تغییرات ${fmt(stats.cv, 2)}٪ نسبتاً بالاست؛ در تفسیر اختلاف‌های کوچک احتیاط کنید.`);

  if (!stats.isNormal) out.push(`آزمون Shapiro–Wilk نرمال بودن را رد می‌کند (W = ${fmt(stats.swW, 4)}، p = ${fmt(stats.swPValue, 4)}). ANOVA به نقض خفیف نرمالی مقاوم است، ولی برای اطمینان: تبدیل لگاریتمی/ریشه دوم یا آزمون ناپارامتری (Kruskal–Wallis) را بررسی کنید.`);

  if (bartlett && !bartlett.isHomogeneous) {
    out.push(`آزمون بارتلت ناهمگنی واریانس‌ها را نشان می‌دهد (χ² = ${fmt(bartlett.chiSquare, 3)}، df = ${bartlett.df}، p = ${fmt(bartlett.pValue, 4)}). پیش از تفسیر قطعی ANOVA، یکی از تبدیل‌های بخش ششم کتاب (جذری، لگاریتمی، زاویه‌ای یا معکوس) را اعمال کنید.`);
  }

  if (stats.n < 5) out.push(`تعداد مشاهده در هر گروه کم است (n = ${stats.n})؛ توان آزمون پایین است و «عدم معنی‌داری» را نباید به معنی «نبود تفاوت» گرفت.`);

  if (anova) {
    const nonSamplingErr = anova.sources.filter(s => s.source.includes('خطا') && !s.source.includes('نمونه‌برداری'));
    const err = nonSamplingErr.find(s => s.source.includes('ب')) ?? nonSamplingErr[0];
    if (err && err.df < 6) out.push(`درجهٔ آزادی خطا ${err.df} است (کمتر از ۶)؛ آزمون F و مقایسهٔ میانگین‌ها قدرت کافی ندارند. افزایش تکرار توصیه می‌شود.`);
    if (anova.splitPlotErrorNote) out.push(anova.splitPlotErrorNote);
  }

  const factors = cfg.factors ?? cfg.plots;
  if (factors && cfg.replications < 3) out.push('تعداد تکرار کمتر از ۳ است؛ برآورد خطا ناپایدار می‌شود.');

  return out;
}

function traitResultBlocks(
  trait: string,
  stats: TraitStats,
  anova: AnovaResult,
  cfg: ExperimentalConfig,
  bartlett?: BartlettResult,
): TutorBlock[] {
  const blocks: TutorBlock[] = [];
  const nonSamplingErr = anova.sources.filter(s => s.source.includes('خطا') && !s.source.includes('نمونه‌برداری'));
  const errA = nonSamplingErr.find(s => s.source.includes('الف')) ?? nonSamplingErr[0];
  const errB = nonSamplingErr.find(s => s.source.includes('ب')) ?? errA;
  // در کرت‌های خردشده، اثر کرت اصلی با خطای الف و بقیه با خطای ب آزمون می‌شوند
  const errFor = (row: any) => (errB !== errA && /اصلی|Main/.test(row.source) ? errA : errB);
  const effectRows = anova.sources.filter(s => !s.source.includes('خطا') && !s.source.includes('کل') && !s.source.includes('تکرار'));

  blocks.push({
    kind: 'result',
    title: `صفت ${trait}`,
    text: `n = ${stats.n} · میانگین = ${fmt(stats.mean)} · انحراف معیار = ${fmt(stats.stdDev)} · CV = ${fmt(stats.cv, 2)}٪ · دامنه: از ${fmt(stats.min)} تا ${fmt(stats.max)}`,
  });

  if (bartlett) {
    blocks.push({
      kind: bartlett.isHomogeneous ? 'interpret' : 'warning',
      title: 'آزمون همگنی واریانس بارتلت',
      text: bartlett.note,
    });
  }

  const main = effectRows[0];
  if (main && errFor(main)) {
    const denom = errFor(main);
    blocks.push({
      kind: 'formula',
      title: 'جای‌گذاری فرمول F',
      text: `F = MS(${main.source.replace(/\s*\(.*\)/, '')}) ÷ MS(${denom.source.replace(/\s*\(.*\)/, '')}) = ${fmt(main.ms, 6)} ÷ ${fmt(denom.ms, 6)} = ${fmt(main.fCalc, 3)}   ⇒   F جدول ۵٪ = ${fmt(main.fTab05, 3)} · F جدول ۱٪ = ${fmt(main.fTab01, 3)}`,
    });
  }

  const sig = effectRows.filter(s => s.significance !== 'ns');
  if (sig.length === 0) {
    blocks.push({
      kind: 'interpret',
      text: `هیچ‌یک از اثرها در سطح ۵٪ معنی‌دار نیست (p برای ${main ? main.source : 'اثر اصلی'} = ${main ? pText(main.pValue) : '—'}). بنابراین مقایسهٔ میانگین‌ها انجام نمی‌شود؛ هر جدول حروف در این حالت بی‌معناست.`,
    });
  } else {
    const parts = sig.map(s => `${s.source} (F = ${fmt(s.fCalc, 2)}، p = ${pText(s.pValue)}، ${s.significance === '**' ? 'در سطح ۱٪' : 'در سطح ۵٪'})`);
    blocks.push({
      kind: 'interpret',
      text: `اثر معنی‌دار: ${parts.join(' ؛ ')}.  با رد فرض صفر، مجاز به مقایسهٔ میانگین‌های همان اثر هستیم.`,
    });
  }

  if (anova.subsampling) {
    blocks.push({
      kind: 'text',
      title: 'تفکیک خطای آزمایشی و خطای نمونه‌برداری',
      text: `چون از هر واحد آزمایشی ${anova.subsampling.samplesPerUnit} نمونه فرعی برداشت شده است، خطا به دو جزء «خطای آزمایشی (بین واحدها، MSE = ${fmt(anova.subsampling.msExperimentalError)})» و «خطای نمونه‌برداری (درون واحدها، MS_ES = ${fmt(anova.subsampling.msSamplingError)})» تفکیک شد. آزمون تیمارها و مقایسه میانگین‌ها دقیقاً بر مبنای خطای آزمایشی (S_X̄ = ${fmt(anova.subsampling.seMean)}، S_d̄ = ${fmt(anova.subsampling.seDiff)}) انجام می‌گیرد.`,
    });
  } else if (errB !== errA) {
    blocks.push({ kind: 'text', text: `این طرح دو خطا دارد: خطای کرت اصلی (الف) با MSE = ${fmt(errA.ms)} و df = ${errA.df}، و خطای کرت فرعی (ب) با MSE = ${fmt(errB.ms)} و df = ${errB.df}. مقایسهٔ عامل فرعی و اثر متقابل با خطای ب انجام می‌شود؛ استفاده از خطای الف نتیجه را محافظه‌کارانه و نادرست می‌کند.` });
  } else if (errB) {
    blocks.push({ kind: 'text', text: `میانگین مربعات خطا (MSE) = ${fmt(errB.ms)} با ${errB.df} درجهٔ آزادی — همین عدد، مقیاس مقایسهٔ میانگین‌ها (SE) را تعیین می‌کند.` });
  }

  const warns = traitWarnings(stats, anova, cfg, bartlett);
  warns.forEach(w => blocks.push({ kind: 'warning', text: w }));
  return blocks;
}

/** ساخت گزارش آموزشی از نتیجهٔ تحلیل */
export function buildTutorReport(params: {
  designType: DesignType;
  config: ExperimentalConfig;
  result: AnalysisResult;
  method?: ComparisonMethod;
  showBookRef?: boolean;
}): TutorReport {
  const { designType, config, result, showBookRef = false } = params;
  const method = params.method ?? Object.values(result.postHocResults)[0]?.method ?? 'DUNCAN';
  const designLabel = DESIGN_LABEL[designType] ?? designType;
  const traits = config.traits.filter(t => result.traitStats[t]);

  const sections: TutorSection[] = [];

  sections.push({
    id: 'intro',
    title: 'این گزارش را چطور بخوانیم؟',
    blocks: [
      { kind: 'text', text: 'هر بخش، یک قدم از کار آماری است: انتخاب طرح، نوشتن مدل، محاسبهٔ F، تصمیم دربارهٔ معنی‌داری، و در پایان مقایسهٔ میانگین‌ها. اعداد داخل متن، همان اعداد تحلیل شما هستند؛ پس می‌توانید هر جمله را با جدول‌های برنامه تطبیق دهید.' },
      { kind: 'text', text: `طرح: ${designLabel} · تیمار: ${config.treatments} · تکرار: ${config.replications} · صفات: ${config.traits.join('، ')}` },
    ],
  });

  sections.push({
    id: 'design',
    title: '۱) چرا این طرح؟',
    blocks: [
      { kind: 'why', text: DESIGN_WHY[designType] ?? '' },
      { kind: 'model', title: 'مدل آماری', text: designModel(designType, config) },
      { kind: 'text', title: 'درجات آزادی', text: designDf(designType, config) },
    ],
  });

  const analysisBlocks: TutorBlock[] = [];
  traits.forEach(t => {
    const anova = result.anovaResults[t];
    if (anova) analysisBlocks.push(...traitResultBlocks(t, result.traitStats[t], anova, config, result.bartlettResults?.[t]));
  });
  sections.push({ id: 'analysis', title: '۲) تجزیهٔ واریانس و تفسیر', blocks: analysisBlocks });

  const compBlocks: TutorBlock[] = [];
  traits.forEach(t => {
    const ph = result.postHocResults[t];
    if (!ph) return;
    compBlocks.push({ kind: 'text', title: `صفت ${t}`, text: `${METHOD_LABEL[method]} — ${ph.isSignificant ? 'اثر تیمار معنی‌دار بود، پس مقایسه انجام شد.' : 'اثر تیمار معنی‌دار نبود، پس مقایسه انجام نشد.'}` });
    if (ph.isSignificant && ph.groups.length) {
      if (method === 'DUNNETT') {
        const ctrl = ph.controlName || ph.groups.find(g => g.letter.includes('شاهد'))?.name || 'شاهد';
        const summary = ph.groups.map(g =>
          g.name === ctrl
            ? `${g.name} (${fmt(g.mean, 3)}) [شاهد]`
            : `${g.name} (${fmt(g.mean, 3)}، اختلاف ${(g.diffWithControl ?? 0) >= 0 ? '+' : ''}${fmt(g.diffWithControl ?? 0, 3)} → ${g.isDifferentFromControl ? 'معنی‌دار *' : 'مشابه شاهد ns'})`
        ).join(' · ');
        compBlocks.push({ kind: 'result', text: summary });
        compBlocks.push({ kind: 'interpret', text: `مقدار بحرانی دانت (D) برابر ${ph.criticalValue != null ? fmt(ph.criticalValue, 4) : '—'} است؛ تیمارهایی که قدرمطلق اختلاف آن‌ها با شاهد (${ctrl}) از D بیشتر باشد، در سطح ۵٪ تفاوت معنی‌دار دارند.` });
      } else {
        const top = ph.groups[0];
        const groups = ph.groups.map(g => `${g.name} (${fmt(g.mean, 3)}) = ${g.letter.toUpperCase()}`).join(' · ');
        compBlocks.push({ kind: 'result', text: groups });
        compBlocks.push({ kind: 'interpret', text: `بالاترین میانگین: ${top.name} با ${fmt(top.mean)}. میانگین‌هایی که حرف مشترک دارند، در سطح ۵٪ تفاوت معنی‌دار ندارند؛ حرف مشترک یعنی «قابل جایگزینی از نظر آماری»، نه «برابر».` });
      }
      compBlocks.push({ kind: 'text', text: METHOD_NOTE[method] });
    }
  });
  if (compBlocks.length) sections.push({ id: 'compare', title: '۳) مقایسهٔ میانگین‌ها', blocks: compBlocks });

  // همبستگی و رگرسیون (وقتی بیش از یک صفت داریم)
  if (result.correlationMatrix && traits.length > 1) {
    const blocks: TutorBlock[] = [];
    const pairs: { a: string; b: string; r: number; sig: string }[] = [];
    for (let i = 0; i < traits.length; i++) {
      for (let j = i + 1; j < traits.length; j++) {
        const c = result.correlationMatrix.matrix[traits[i]]?.[traits[j]];
        if (c) pairs.push({ a: traits[i], b: traits[j], r: c.r, sig: c.significance });
      }
    }
    const sig = pairs.filter(pr => pr.sig !== 'ns').sort((x, y) => Math.abs(y.r) - Math.abs(x.r));
    if (sig.length === 0) {
      blocks.push({ kind: 'interpret', text: 'هیچ همبستگی معنی‌داری بین صفات دیده نشد؛ یعنی تغییر یک صفت لزوماً با تغییر صفت دیگر همراه نیست.' });
    } else {
      const top = sig.slice(0, 3).map(pr => `${pr.a} ↔ ${pr.b} (r = ${fmt(pr.r, 3)}${pr.sig === '**' ? '، در سطح ۱٪' : '، در سطح ۵٪'})`).join(' ؛ ');
      blocks.push({ kind: 'result', text: `همبستگی‌های معنی‌دار: ${top}` });
      const strongest = sig[0];
      const dir = strongest.r > 0 ? 'مستقیم' : 'معکوس';
      const strength = Math.abs(strongest.r) > 0.7 ? 'قوی' : Math.abs(strongest.r) > 0.4 ? 'متوسط' : 'ضعیف';
      blocks.push({ kind: 'interpret', text: `قوی‌ترین رابطه ${dir} و ${strength} است: با افزایش ${strongest.a}، صفت ${strongest.b} تمایل به ${strongest.r > 0 ? 'افزایش' : 'کاهش'} دارد. r فقط «همراهی» را نشان می‌دهد، نه علت؛ برای ادعای علّی به تجزیهٔ علیت یا آزمایش کنترل‌شده نیاز است.` });
    }
    const reg = result.regressionResults?.[0];
    if (reg) {
      blocks.push({ kind: 'formula', title: 'رگرسیون خطی', text: `${reg.equation}   ·   R² = ${fmt(reg.rSquare, 4)}` });
      blocks.push({ kind: 'interpret', text: reg.rSquare < 0.3
        ? `R² = ${fmt(reg.rSquare, 3)} یعنی مدل ضعیف است و ${reg.independentTrait} تنها بخش کوچکی از تغییرات ${reg.dependentTrait} را توضیح می‌دهد؛ به متغیرهای دیگر هم نیاز است.`
        : `R² = ${fmt(reg.rSquare, 3)} یعنی حدود ${fmt(reg.rSquare * 100, 1)}٪ از تغییرات ${reg.dependentTrait} با ${reg.independentTrait} توضیح داده می‌شود.`});
    }
    sections.push({ id: 'correlation', title: '۴) همبستگی و رگرسیون', blocks });
  }

  // توصیه‌های سراسری
  const advise: TutorBlock[] = [];
  const anySig = Object.values(result.anovaResults).some(a =>
    a.sources.some(s => s.significance !== 'ns' && !s.source.includes('خطا') && !s.source.includes('کل') && !s.source.includes('تکرار')));
  if (!anySig) advise.push({ kind: 'next', text: 'هیچ اثر معنی‌داری پیدا نشد. پیش از نتیجه‌گیری «بی‌اثر بودن تیمار»، توان آزمون و CV را بررسی کنید؛ با تکرار کم، تفاوت واقعی هم دیده نمی‌شود.' });
  if (traits.length > 1 && result.correlationMatrix) advise.push({ kind: 'next', text: 'برای صفات چندگانه، تب همبستگی را ببینید؛ همبستگی معنی‌دار می‌تواند سرنخ اثر غیرمستقیم باشد (و بعداً تجزیهٔ علیت).' });
  if (!result.correlationMatrix && traits.length === 1) advise.push({ kind: 'next', text: 'اگر صفت دوم (مثلاً ارتفاع یا وزن خشک) هم اندازه‌گیری شده، آن را اضافه کنید تا همبستگی و رگرسیون هم بررسی شود.' });
  advise.push({ kind: 'next', text: 'برای گزارش پایان‌نامه: جدول ANOVA + جدول مقایسهٔ میانگین + یک جمله دربارهٔ پیش‌فرض‌ها (نرمالی و یکنواختی واریانس) را کنار هم بیاورید.' });
  advise.push({
    kind: 'warning',
    title: 'محدودیت‌های این تحلیل',
    text: '۱) برآورد تک‌دادهٔ گمشده با فرمول یتس در طرح‌های RCBD، مربع لاتین و کرت‌های خردشده و همچنین CRD نامتعادل پشتیبانی می‌شود، اما در صورت وجود چند دادهٔ گمشده هم‌زمان باید ابتدا برآورد تکراری انجام شود. ۲) نرمالیته روی دادهٔ خام بررسی شده است، نه باقیمانده‌های مدل. ۳) در صورت ناهمگنی واریانس‌ها، از تبدیل‌های لگاریتمی، رادیکالی، زاویه‌ای یا معکوس استفاده کنید.',
  });
  if (showBookRef && BOOK_REFERENCE[designType]) {
    const ref = BOOK_REFERENCE[designType];
    advise.push({
      kind: 'text',
      title: 'مرجع کتاب',
      text: `${ref.chapter} (${ref.pages}) — مثال‌های متناظر: ${ref.examples}`,
    });
  }
  sections.push({ id: 'advice', title: '۵) گام بعدی', blocks: advise });

  const plainText = [
    `گزارش آموزشی — ${designLabel}`,
    '',
    ...sections.map(s => [`## ${s.title}`, ...s.blocks.map(b => (b.title ? `**${b.title}:** ${b.text}` : b.text)), ''].join('\n')),
  ].join('\n');

  return {
    title: `گزارش آموزشی تحلیل — ${designLabel}`,
    subtitle: `${config.treatments} تیمار · ${config.replications} تکرار · ${traits.length} صفت`,
    sections,
    plainText,
  };
}

/** راهنمای انتخاب طرح — برای صفحهٔ آموزش، بدون نیاز به داده */
export function designGuide(): { id: DesignType; title: string; when: string; model: string }[] {
  return (['CRD', 'RCBD', 'LSD', 'FACTORIAL', 'SPLIT_PLOT'] as DesignType[]).map(id => ({
    id,
    title: DESIGN_LABEL[id],
    when: DESIGN_WHY[id],
    model: MODEL[id],
  }));
}
