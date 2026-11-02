/**
 * test-designs.mjs — بازبینی سریع ۵ طرح با موتور محلی (بدون سرور)
 * این فایل جای اسکریپت قدیمی را گرفته که به اندپوینت ناموجود /api/analysis/run درخواست می‌زد.
 * اجرا: npx tsx test-designs.mjs
 * تست‌های کامل: npm test
 */
import { runLocalAnalysis } from './src/services/localEngine.ts';

const cases = [
  { name: 'CRD', design: 'CRD', traits: ['Yield'], cfg: { treatments: 4, replications: 4 }, values: { N0: [2.536, 2.458, 2.741, 2.612], N50: [2.883, 3.025, 2.756, 2.941], N100: [3.585, 3.312, 3.488, 3.741], N150: [4.016, 3.825, 3.912, 4.105] } },
  { name: 'RCBD', design: 'RCBD', traits: ['Yield'], cfg: { treatments: 5, replications: 4 }, values: { V1: [3.12, 3.05, 3.18, 2.95], V2: [2.98, 3.15, 3.02, 3.08], V3: [3.45, 3.62, 3.51, 3.58], V4: [3.21, 3.08, 3.35, 3.42], V5: [2.87, 2.75, 2.92, 2.81] } },
];

let failures = 0;
for (const c of cases) {
  const data = [];
  let i = 0;
  for (const [t, arr] of Object.entries(c.values)) {
    arr.forEach((v, r) => data.push({ id: String(++i), rep: r + 1, treatment: t, values: { [c.traits[0]]: String(v) } }));
  }
  const res = runLocalAnalysis({
    data, traits: c.traits, designType: c.design,
    config: { ...c.cfg, traits: c.traits }, method: 'DUNCAN',
  });
  const anova = res.anovaResults[c.traits[0]];
  const ph = res.postHocResults[c.traits[0]];
  const maxF = Math.max(...anova.sources.map(s => s.fCalc));
  const ok = maxF > 0 && ph.groups.length > 0;
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${c.name.padEnd(5)} maxF=${maxF.toFixed(2)} groups=${ph.groups.map(g => g.name + ':' + g.letter).join(' ')}`);
}

console.log(failures ? `\n${failures} مورد ناموفق` : '\nهمهٔ موارد سالم');
process.exit(failures ? 1 : 0);
