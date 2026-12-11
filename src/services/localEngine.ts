/**
 * localEngine.ts — اجرای محاسبات مستقیماً در مرورگر (کلاینت)
 * تحلیل کامل آماری، تجزیه واریانس، مقایسه میانگین، برش اثر متقابل، منحنی پاسخ و کدهای نرم‌افزاری
 */
import { StatsEngine } from '../engine/statsEngine';
import type { DataRow, ExperimentalConfig, DesignType, ComparisonMethod, AnalysisResult } from '../types';

export function runLocalAnalysis(params: {
  data: DataRow[];
  traits: string[];
  designType: DesignType;
  config: ExperimentalConfig;
  method: ComparisonMethod;
}): AnalysisResult {
  const { data, traits, designType, config, method } = params;

  const traitStats = StatsEngine.calculateStats(data, traits);

  let anovaResults: AnalysisResult['anovaResults'] = {};
  if (designType === 'CRD') anovaResults = StatsEngine.crdAnova(data, traits, config);
  else if (designType === 'RCBD') anovaResults = StatsEngine.rcbdAnova(data, traits, config);
  else if (designType === 'LSD') anovaResults = StatsEngine.lsdAnova(data, traits, config);
  else if (designType === 'FACTORIAL') anovaResults = StatsEngine.factorialAnova(data, traits, config);
  else if (designType === 'SPLIT_PLOT') anovaResults = StatsEngine.splitPlotAnova(data, traits, config);

  const postHocResults: AnalysisResult['postHocResults'] = {};
  traits.forEach(trait => {
    if (anovaResults[trait]) {
      postHocResults[trait] = StatsEngine.postHoc(data, trait, anovaResults[trait], method, config);
    }
  });

  // آزمون همگنی واریانس بارتلت (Bartlett's Test)
  const bartlettMap = StatsEngine.bartlettTest(data, traits, designType, config);
  const bartlettResults = Object.keys(bartlettMap).length > 0 ? bartlettMap : undefined;

  // برش اثر متقابل (اثرات ساده) برای آزمایش‌های فاکتوریل و کرت‌های خردشده
  let interactionSlices: AnalysisResult['interactionSlices'];
  if (designType === 'FACTORIAL' || designType === 'SPLIT_PLOT') {
    const slicesMap: Record<string, ReturnType<typeof StatsEngine.calculateInteractionSlices>> = {};
    traits.forEach(trait => {
      if (anovaResults[trait]) {
        const s = StatsEngine.calculateInteractionSlices(data, trait, anovaResults[trait], config);
        if (s.length > 0) slicesMap[trait] = s;
      }
    });
    if (Object.keys(slicesMap).length > 0) interactionSlices = slicesMap;
  }

  let correlationMatrix: AnalysisResult['correlationMatrix'];
  let regressionResults: AnalysisResult['regressionResults'];
  let polynomialResponses: AnalysisResult['polynomialResponses'];
  if (traits.length > 1) {
    correlationMatrix = StatsEngine.correlationMatrix(data, traits);
    regressionResults = [];
    polynomialResponses = [];
    for (let i = 0; i < traits.length; i++) {
      for (let j = i + 1; j < traits.length; j++) {
        regressionResults.push(StatsEngine.regression(data, traits[i], traits[j]));
        const poly = StatsEngine.polynomialResponse(data, traits[i], traits[j]);
        if (poly) polynomialResponses.push(poly);
      }
    }
  }

  // تولید کدها و خروجی کامل SAS 9.4 (PROC GLM/MEANS/UNIVARIATE/CORR/REG)، R، SPSS و MSTAT-C
  const softwareCode = StatsEngine.generateSoftwareCode(data, traits, designType, config, anovaResults, {
    postHocResults,
    bartlettResults,
    traitStats,
    correlationMatrix,
    regressionResults,
    interactionSlices,
  });

  return {
    traitStats,
    anovaResults,
    postHocResults,
    bartlettResults,
    correlationMatrix,
    regressionResults,
    polynomialResponses,
    interactionSlices,
    softwareCode,
  };
}
