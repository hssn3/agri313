/**
 * tests/scientific_audit.test.ts
 * ممیزی علمی مستقل ورودی در برابر خروجی سامانه پیش از تحویل به کارفرما
 * مقایسه مستقیم خروجی موتور آماری و پارس CSV با مقادیر مرجع تحلیلی و کتاب دکتر پیغمبری
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { StatsEngine } from '../src/engine/statsEngine.js';
import { runLocalAnalysis } from '../src/services/localEngine.js';
import { DesignType } from '../src/types/index.js';
import {
  SAMPLE_DATA,
  CRD_SUBSAMPLING_SAMPLE,
  RCBD_SUBSAMPLING_SAMPLE,
} from '../src/services/sampleData.js';

const close = (a: number, b: number, tol = 0.01) => Math.abs(a - b) <= tol;
const rowBy = (res: any, needle: string) => res.sources.find((s: any) => s.source.includes(needle));
const fmt = (n: number | undefined, d = 4) => (typeof n === 'number' && Number.isFinite(n) ? Number(n.toFixed(d)) : n);

test('ممیزی علمی ۱: دیتاست کنترل‌شده CRD (ANOVA + CV% + بارتلت + LSD 5%)', () => {
  const rows = [
    { id: '1', rep: 1, treatment: 'A', values: { Value: '10' } },
    { id: '2', rep: 2, treatment: 'A', values: { Value: '12' } },
    { id: '3', rep: 3, treatment: 'A', values: { Value: '14' } },
    { id: '4', rep: 4, treatment: 'A', values: { Value: '12' } },
    { id: '5', rep: 1, treatment: 'B', values: { Value: '16' } },
    { id: '6', rep: 2, treatment: 'B', values: { Value: '17' } },
    { id: '7', rep: 3, treatment: 'B', values: { Value: '18' } },
    { id: '8', rep: 4, treatment: 'B', values: { Value: '17' } },
    { id: '9', rep: 1, treatment: 'C', values: { Value: '18' } },
    { id: '10', rep: 2, treatment: 'C', values: { Value: '22' } },
    { id: '11', rep: 3, treatment: 'C', values: { Value: '26' } },
    { id: '12', rep: 4, treatment: 'C', values: { Value: '22' } },
  ];
  const cfg = { treatments: 3, replications: 4, traits: ['Value'] };
  const full = runLocalAnalysis({
    data: rows,
    traits: ['Value'],
    designType: DesignType.CRD,
    config: cfg,
    method: 'LSD',
  });

  const anova = full.anovaResults.Value;
  const tr = rowBy(anova, 'تیمار');
  const er = rowBy(anova, 'خطا');
  const tot = rowBy(anova, 'کل');
  const bart = full.bartlettResults!.Value;
  const ph = full.postHocResults.Value;

  console.log('AUDIT_CRD_CONTROLLED:', JSON.stringify({
    grandMean: fmt(anova.grandMean),
    trt: { df: tr.df, ss: fmt(tr.ss), ms: fmt(tr.ms), fCalc: fmt(tr.fCalc), pValue: fmt(tr.pValue), sig: tr.significance },
    err: { df: er.df, ss: fmt(er.ss), ms: fmt(er.ms) },
    tot: { df: tot.df, ss: fmt(tot.ss) },
    cv: fmt(anova.cv),
    bartlett: { chiSquare: fmt(bart.chiSquare), df: bart.df, pValue: fmt(bart.pValue), C: fmt(bart.correctionFactor), homo: bart.isHomogeneous },
    lsd05: { criticalValue: fmt(ph.criticalValue), groups: ph.groups.map((g: any) => `${g.name}:${g.mean}(${g.letter})`) },
  }));

  assert.equal(tr.df, 2);
  assert.equal(er.df, 9);
  assert.equal(tot.df, 11);
  assert.ok(close(tr.ss, 200.0, 1e-4));
  assert.ok(close(er.ss, 42.0, 1e-4));
  assert.ok(close(tot.ss, 242.0, 1e-4));
  assert.ok(close(tr.ms, 100.0, 1e-4));
  assert.ok(close(er.ms, 4.6667, 1e-3));
  assert.ok(close(tr.fCalc, 21.4286, 1e-3));
  assert.ok(close(tr.pValue, 0.00038, 0.0002));
  assert.ok(close(anova.cv!, 12.7073, 0.01));
  assert.ok(close(bart.chiSquare, 4.3867, 0.01));
  assert.equal(bart.df, 2);
  assert.ok(close(bart.pValue, 0.1115, 0.005));
  assert.equal(bart.isHomogeneous, true);
  assert.ok(close(ph.criticalValue, 3.4556, 0.01));
  assert.deepEqual(ph.groups.map((g: any) => `${g.name}:${g.letter}`), ['C:a', 'B:b', 'A:c']);
});

test('ممیزی علمی ۱-ب: دیتاست کنترل‌شده RCBD (۳ تیمار × ۳ بلوک)', () => {
  const rows = [
    { id: '1', rep: 1, treatment: 'T1', values: { Value: '10' } },
    { id: '2', rep: 1, treatment: 'T2', values: { Value: '14' } },
    { id: '3', rep: 1, treatment: 'T3', values: { Value: '18' } },
    { id: '4', rep: 2, treatment: 'T1', values: { Value: '12' } },
    { id: '5', rep: 2, treatment: 'T2', values: { Value: '18' } },
    { id: '6', rep: 2, treatment: 'T3', values: { Value: '21' } },
    { id: '7', rep: 3, treatment: 'T1', values: { Value: '14' } },
    { id: '8', rep: 3, treatment: 'T2', values: { Value: '19' } },
    { id: '9', rep: 3, treatment: 'T3', values: { Value: '27' } },
  ];
  const cfg = { treatments: 3, replications: 3, traits: ['Value'] };
  const full = runLocalAnalysis({
    data: rows,
    traits: ['Value'],
    designType: DesignType.RCBD,
    config: cfg,
    method: 'LSD',
  });

  const anova = full.anovaResults.Value;
  const blk = rowBy(anova, 'بلوک');
  const tr = rowBy(anova, 'تیمار');
  const er = rowBy(anova, 'خطا');
  const tot = rowBy(anova, 'کل');

  console.log('AUDIT_RCBD_CONTROLLED:', JSON.stringify({
    grandMean: fmt(anova.grandMean),
    blk: { df: blk.df, ss: fmt(blk.ss), ms: fmt(blk.ms), fCalc: fmt(blk.fCalc), sig: blk.significance },
    trt: { df: tr.df, ss: fmt(tr.ss), ms: fmt(tr.ms), fCalc: fmt(tr.fCalc), sig: tr.significance },
    err: { df: er.df, ss: fmt(er.ss), ms: fmt(er.ms) },
    tot: { df: tot.df, ss: fmt(tot.ss) },
    cv: fmt(anova.cv),
  }));

  assert.equal(blk.df, 2);
  assert.equal(tr.df, 2);
  assert.equal(er.df, 4);
  assert.equal(tot.df, 8);
  assert.ok(close(blk.ss, 54.0, 1e-4));
  assert.ok(close(blk.ms, 27.0, 1e-4));
  assert.ok(close(blk.fCalc, 10.80, 1e-3));
  assert.ok(close(tr.ss, 150.0, 1e-4));
  assert.ok(close(tr.ms, 75.0, 1e-4));
  assert.ok(close(tr.fCalc, 30.00, 1e-3));
  assert.ok(close(er.ss, 10.0, 1e-4));
  assert.ok(close(er.ms, 2.50, 1e-4));
  assert.ok(close(tot.ss, 214.0, 1e-4));
  assert.ok(close(anova.cv!, 9.30, 0.01));
});

test('ممیزی علمی ۱-ج: دیتاست کنترل‌شده Subsampling در CRD (۲ تیمار × ۲ تکرار × ۲ نمونه)', () => {
  const rows = [
    { id: '1', rep: 1, sample: 1, treatment: 'A', values: { Value: '10' } },
    { id: '2', rep: 1, sample: 2, treatment: 'A', values: { Value: '12' } },
    { id: '3', rep: 2, sample: 1, treatment: 'A', values: { Value: '14' } },
    { id: '4', rep: 2, sample: 2, treatment: 'A', values: { Value: '16' } },
    { id: '5', rep: 1, sample: 1, treatment: 'B', values: { Value: '20' } },
    { id: '6', rep: 1, sample: 2, treatment: 'B', values: { Value: '22' } },
    { id: '7', rep: 2, sample: 1, treatment: 'B', values: { Value: '26' } },
    { id: '8', rep: 2, sample: 2, treatment: 'B', values: { Value: '24' } },
  ];
  const cfg = { treatments: 2, replications: 2, samplesPerUnit: 2, traits: ['Value'] };
  const full = runLocalAnalysis({
    data: rows,
    traits: ['Value'],
    designType: DesignType.CRD,
    config: cfg,
    method: 'LSD',
  });

  const anova = full.anovaResults.Value;
  const tr = rowBy(anova, 'تیمار');
  const errExp = rowBy(anova, 'خطای آزمایشی');
  const errSub = rowBy(anova, 'نمونه‌برداری');
  const tot = rowBy(anova, 'کل');
  const ph = full.postHocResults.Value;

  console.log('AUDIT_SUBSAMPLING_CRD_CONTROLLED:', JSON.stringify({
    grandMean: fmt(anova.grandMean),
    trt: { df: tr.df, ss: fmt(tr.ss), ms: fmt(tr.ms), fCalc: fmt(tr.fCalc), sig: tr.significance },
    errExp: { df: errExp.df, ss: fmt(errExp.ss), ms: fmt(errExp.ms), fCalc: fmt(errExp.fCalc) },
    errSub: { df: errSub.df, ss: fmt(errSub.ss), ms: fmt(errSub.ms) },
    tot: { df: tot.df, ss: fmt(tot.ss) },
    cv: fmt(anova.cv),
    postHocDfE: ph.dfE,
    postHocMse: fmt(ph.mse),
  }));

  assert.equal(tr.df, 1);
  assert.equal(errExp.df, 2);
  assert.equal(errSub.df, 4);
  assert.equal(tot.df, 7);
  assert.ok(close(tr.ss, 200.0, 1e-4));
  assert.ok(close(tr.ms, 200.0, 1e-4));
  assert.ok(close(errExp.ss, 32.0, 1e-4));
  assert.ok(close(errExp.ms, 16.0, 1e-4));
  assert.ok(close(errSub.ss, 8.0, 1e-4));
  assert.ok(close(errSub.ms, 2.0, 1e-4));
  assert.ok(close(tot.ss, 240.0, 1e-4));
  // F تیمار حتماً باید از تقسیم MS_t بر خطای آزمایشی MS_Ea=16 به دست آید (= 12.50)، نه خطای نمونه‌برداری (= 100)
  assert.ok(close(tr.fCalc, 12.50, 1e-4));
  assert.ok(close(errExp.fCalc, 8.00, 1e-4));
  assert.equal(ph.dfE, 2);
  assert.ok(close(ph.mse, 16.0, 1e-4));
});

test('ممیزی علمی ۲: استخراج ارقام واقعی موتور روی طرح‌های کتاب دکتر پیغمبری (CRD, RCBD, LSD, Factorial, Split-Plot, Subsampling)', () => {
  // 1) CRD (Ex 1-3, p. 32)
  const crd = SAMPLE_DATA.CRD;
  const crdFull = runLocalAnalysis({ data: crd.data, traits: ['Yield'], designType: DesignType.CRD, config: crd.config, method: 'LSD' });
  const crdA = crdFull.anovaResults.Yield;

  // 2) RCBD (Ex 1-4, p. 91)
  const rcbd = SAMPLE_DATA.RCBD;
  const rcbdFull = runLocalAnalysis({ data: rcbd.data, traits: ['Yield'], designType: DesignType.RCBD, config: rcbd.config, method: 'DUNCAN' });
  const rcbdA = rcbdFull.anovaResults.Yield;

  // 2-b) Latin Square 4x4 (Ex 1-5, p. 130)
  const lsd = SAMPLE_DATA.LSD;
  const lsdFull = runLocalAnalysis({ data: lsd.data, traits: ['Yield'], designType: DesignType.LSD, config: lsd.config, method: 'DUNCAN' });
  const lsdA = lsdFull.anovaResults.Yield;

  // 3) Factorial 2x2 (Ex 2-8, p. 209)
  const fac = SAMPLE_DATA.FACTORIAL;
  const facFull = runLocalAnalysis({ data: fac.data, traits: ['RootYield'], designType: DesignType.FACTORIAL, config: fac.config, method: 'DUNCAN' });
  const facA = facFull.anovaResults.RootYield;

  // 3-b) Split-Plot (Ex 1-11, p. 318)
  const sp = SAMPLE_DATA.SPLIT_PLOT;
  const spFull = runLocalAnalysis({ data: sp.data, traits: ['Yield'], designType: DesignType.SPLIT_PLOT, config: sp.config, method: 'DUNCAN' });
  const spA = spFull.anovaResults.Yield;

  // 4) Subsampling CRD (Ex 3-3, p. 47-48)
  const subCrd = CRD_SUBSAMPLING_SAMPLE;
  const subCrdFull = runLocalAnalysis({ data: subCrd.data, traits: ['Score'], designType: DesignType.CRD, config: subCrd.config, method: 'LSD' });
  const subCrdA = subCrdFull.anovaResults.Score;

  // 5) Subsampling RCBD (Ex 12-4, p. 110)
  const subRcbd = RCBD_SUBSAMPLING_SAMPLE;
  const subRcbdFull = runLocalAnalysis({ data: subRcbd.data, traits: ['WeightGain'], designType: DesignType.RCBD, config: subRcbd.config, method: 'DUNCAN' });
  const subRcbdA = subRcbdFull.anovaResults.WeightGain;

  // 6) Bartlett heterogeneous
  const bartHet = StatsEngine.bartlettTestFromVariances('Bacteria', [
    { name: 't0', variance: 2.0, df: 5 },
    { name: 't24', variance: 25.0, df: 5 },
    { name: 't48', variance: 400.0, df: 5 },
  ])!;

  console.log('AUDIT_TEXTBOOK_CRD:', JSON.stringify({
    trt: rowBy(crdA, 'تیمار'),
    err: rowBy(crdA, 'خطا'),
    cv: fmt(crdA.cv),
    bart: { chi2: fmt(crdFull.bartlettResults?.Yield?.chiSquare), p: fmt(crdFull.bartlettResults?.Yield?.pValue) },
    lsd05: fmt(crdFull.postHocResults.Yield.criticalValue),
    groups: crdFull.postHocResults.Yield.groups.map((g: any) => `${g.name}:${fmt(g.mean, 2)}(${g.letter})`),
  }));

  console.log('AUDIT_TEXTBOOK_RCBD:', JSON.stringify({
    blk: rowBy(rcbdA, 'بلوک'),
    trt: rowBy(rcbdA, 'تیمار'),
    err: rowBy(rcbdA, 'خطا'),
    cv: fmt(rcbdA.cv),
    groups: rcbdFull.postHocResults.Yield.groups.map((g: any) => `${g.name}:${fmt(g.mean, 3)}(${g.letter})`),
  }));

  console.log('AUDIT_TEXTBOOK_LSD:', JSON.stringify({
    row: rowBy(lsdA, 'ردیف'),
    col: rowBy(lsdA, 'ستون'),
    trt: rowBy(lsdA, 'تیمار'),
    err: rowBy(lsdA, 'خطا'),
    tot: rowBy(lsdA, 'کل'),
    cv: fmt(lsdA.cv),
  }));

  console.log('AUDIT_TEXTBOOK_FACTORIAL:', JSON.stringify({
    A: rowBy(facA, 'فاکتور A'),
    B: rowBy(facA, 'فاکتور B'),
    AB: rowBy(facA, 'A×B'),
    err: rowBy(facA, 'خطا'),
    cv: fmt(facA.cv),
  }));

  console.log('AUDIT_TEXTBOOK_SPLIT_PLOT:', JSON.stringify({
    rep: rowBy(spA, 'تکرار'),
    A: rowBy(spA, 'عامل اصلی'),
    Ea: rowBy(spA, 'خطای الف'),
    B: rowBy(spA, 'عامل فرعی'),
    AB: rowBy(spA, 'A×B'),
    Eb: rowBy(spA, 'خطای ب'),
    tot: rowBy(spA, 'کل'),
    cv: fmt(spA.cv),
  }));

  console.log('AUDIT_TEXTBOOK_SUBSAMPLING_CRD:', JSON.stringify({
    trt: rowBy(subCrdA, 'تیمار'),
    errExp: rowBy(subCrdA, 'خطای آزمایشی'),
    errSub: rowBy(subCrdA, 'نمونه‌برداری'),
    cv: fmt(subCrdA.cv),
    seDiff: fmt(subCrdA.subsampling?.seDiff),
    seMean: fmt(subCrdA.subsampling?.seMean),
    postHocDfE: subCrdFull.postHocResults.Score.dfE,
    postHocMse: fmt(subCrdFull.postHocResults.Score.mse),
  }));

  console.log('AUDIT_TEXTBOOK_SUBSAMPLING_RCBD:', JSON.stringify({
    blk: rowBy(subRcbdA, 'بلوک'),
    trt: rowBy(subRcbdA, 'تیمار'),
    errExp: rowBy(subRcbdA, 'خطای آزمایشی'),
    errSub: rowBy(subRcbdA, 'نمونه‌برداری'),
    cv: fmt(subRcbdA.cv),
    postHocDfE: subRcbdFull.postHocResults.WeightGain.dfE,
    postHocMse: fmt(subRcbdFull.postHocResults.WeightGain.mse),
  }));

  console.log('AUDIT_BARTLETT_HETERO:', JSON.stringify({
    chiSquare: fmt(bartHet.chiSquare),
    df: bartHet.df,
    pValue: bartHet.pValue,
    C: fmt(bartHet.correctionFactor),
    sig: bartHet.significance,
    homo: bartHet.isHomogeneous,
  }));

  assert.equal(rowBy(crdA, 'تیمار').significance, '*');
  assert.equal(rowBy(rcbdA, 'تیمار').significance, '**');
  assert.equal(rowBy(lsdA, 'تیمار').significance, '**');
  assert.equal(rowBy(facA, 'فاکتور A').significance, '**');
  assert.equal(rowBy(spA, 'عامل اصلی').significance, '**');
  assert.equal(rowBy(spA, 'عامل فرعی').significance, '**');
  assert.equal(rowBy(subCrdA, 'تیمار').significance, '*');
  assert.equal(rowBy(subRcbdA, 'تیمار').significance, '**');
  assert.equal(bartHet.isHomogeneous, false);
});

test('ممیزی علمی ۳: حالت‌های مرزی CSV در مسیر واقعی Express (/api/analysis/parse-csv)', async () => {
  process.env.NO_LISTEN = '1';
  process.env.BASE_PATH = '';
  const { default: app } = await import('../dist-server/index.js');

  const srv = await new Promise<any>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const base = `http://127.0.0.1:${srv.address().port}`;
  const postCsv = async (csv: string) => {
    const r = await fetch(`${base}/api/analysis/parse-csv`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csv }),
    });
    return { status: r.status, json: await r.json() };
  };

  try {
    // 1) Persian digits, Persian decimal, extra spaces, blank trailing lines
    const c1 = await postCsv('  treatment , rep , Yield \n A , ۱ , ۱۰٫۵ \n A , ۲ , ۱۲٫۵ \n B , ۱ , ۱۶٫۰ \n B , ۲ , ۱۸٫۰ \n\n  \n');
    assert.equal(c1.status, 200);
    assert.equal(c1.json.data.rows.length, 4);
    assert.equal(c1.json.data.rows[0].treatment, 'A');
    assert.equal(c1.json.data.rows[0].rep, 1);
    assert.equal(c1.json.data.rows[0].values.Yield, '10.5');

    // 2) Semicolon delimiter + quoted commas
    const c2 = await postCsv('treatment;rep;Yield\n"تیمار، الف";1;12.4\n"تیمار، ب";1;15.8');
    assert.equal(c2.status, 200);
    assert.equal(c2.json.data.delimiter, ';');
    assert.equal(c2.json.data.rows[0].treatment, 'تیمار، الف');

    // 3) Missing treatment column -> 400
    const c3 = await postCsv('rep,Yield\n1,10\n2,12');
    assert.equal(c3.status, 400);

    // 4) Non-integer rep -> 400
    const c4 = await postCsv('treatment,rep,Yield\nA,1.5,10\nB,2,12');
    assert.equal(c4.status, 400);

    // 5) Missing rep column -> auto-number per treatment + warning
    const c5 = await postCsv('treatment,Yield\nA,10\nA,12\nB,16\nB,18');
    assert.equal(c5.status, 200);
    assert.deepEqual(c5.json.data.rows.map((r: any) => r.rep), [1, 2, 1, 2]);
    assert.ok(c5.json.data.warnings.length > 0);

    console.log('AUDIT_CSV_EDGE_CASES:', JSON.stringify({
      persianAndSpaces: { status: c1.status, rows: c1.json.data.rows.length, firstVal: c1.json.data.rows[0].values.Yield },
      semicolonAndQuotes: { status: c2.status, delimiter: c2.json.data.delimiter, firstTrt: c2.json.data.rows[0].treatment },
      missingTreatment: { status: c3.status, error: c3.json.error },
      decimalRep: { status: c4.status, error: c4.json.error },
      autoRepCrd: { status: c5.status, reps: c5.json.data.rows.map((r: any) => r.rep), warnings: c5.json.data.warnings.length },
    }));
  } finally {
    await new Promise((resolve) => srv.close(resolve));
  }
});

test('ممیزی علمی ۴: تست سخت‌گیرانه موتور خروجی SAS 9.4 (PROC GLM/MEANS/UNIVARIATE/CORR/REG + ODS HTMLBlue + XSS)', () => {
  // الف) دیتاست چندصفته CRD برای بررسی همزمان GLM (۲ صفت) + BARTLETT + هر ۵ روش MEANS + UNIVARIATE + CORR + REG
  const multiRows = [
    { id: '1', rep: 1, treatment: 'T1', values: { Yield: '10', Height: '50' } },
    { id: '2', rep: 2, treatment: 'T1', values: { Yield: '12', Height: '54' } },
    { id: '3', rep: 3, treatment: 'T1', values: { Yield: '14', Height: '58' } },
    { id: '4', rep: 1, treatment: 'T2', values: { Yield: '16', Height: '64' } },
    { id: '5', rep: 2, treatment: 'T2', values: { Yield: '18', Height: '67' } },
    { id: '6', rep: 3, treatment: 'T2', values: { Yield: '20', Height: '72' } },
    { id: '7', rep: 1, treatment: 'T3', values: { Yield: '22', Height: '78' } },
    { id: '8', rep: 2, treatment: 'T3', values: { Yield: '24', Height: '82' } },
    { id: '9', rep: 3, treatment: 'T3', values: { Yield: '26', Height: '85' } },
  ];
  const multiCfg = {
    treatments: 3,
    replications: 3,
    traits: ['Yield', 'Height'],
    researchTitle: 'آزمایش <script>alert(1)</script> ممیزی SAS',
  };

  const methods = ['DUNCAN', 'TUKEY', 'LSD', 'SNK', 'DUNNETT'] as const;
  const expectedHeaders: Record<(typeof methods)[number], string> = {
    DUNCAN: "Duncan's Multiple Range Test",
    TUKEY: "Tukey's Studentized Range (HSD) Test",
    LSD: 't Tests (LSD)',
    SNK: 'Student-Newman-Keuls Test',
    DUNNETT: "Dunnett's t Tests",
  };

  for (const m of methods) {
    const res = runLocalAnalysis({
      data: multiRows,
      traits: ['Yield', 'Height'],
      designType: DesignType.CRD,
      config: multiCfg,
      method: m,
    });
    const sc = res.softwareCode!;
    assert.ok(sc, `softwareCode برای روش ${m} باید تولید شود`);
    assert.ok(sc.sasOutput.includes('Class Level Information'), 'Class Level Information موجود باشد');
    assert.ok(sc.sasOutput.includes('Dependent Variable: Yield'), 'صفت اول (Yield) در خروجی GLM باشد');
    assert.ok(sc.sasOutput.includes('Dependent Variable: Height'), 'صفت دوم (Height) نیز در خروجی GLM باشد');
    assert.ok(sc.sasOutput.includes('Type I SS') && sc.sasOutput.includes('Type III SS'), 'جداول Type I و Type III موجود باشند');
    assert.ok(sc.sasOutput.includes("Bartlett's Test for Homogeneity"), 'خروجی HOVTEST=BARTLETT موجود باشد');
    assert.ok(sc.sasOutput.includes(expectedHeaders[m]), `عنوان آزمون ${m} باید در خروجی SAS باشد`);
    assert.ok(sc.sasSections?.univariate?.includes('The UNIVARIATE Procedure'), 'بخش PROC UNIVARIATE تولید شود');
    assert.ok(sc.sasSections?.univariate?.includes('Shapiro-Wilk'), 'آزمون شاپیرو-ویلک در PROC UNIVARIATE باشد');
    assert.ok(sc.sasSections?.corr?.includes('The CORR Procedure'), 'بخش PROC CORR تولید شود');
    assert.ok(sc.sasSections?.corr?.includes('Pearson Correlation Coefficients'), 'ماتریس همبستگی پیرسون در PROC CORR باشد');
    assert.ok(sc.sasSections?.reg?.includes('The REG Procedure'), 'بخش PROC REG تولید شود');
    assert.ok(sc.sasSections?.reg?.includes('Parameter Estimates'), 'جدول Parameter Estimates در PROC REG باشد');

    // اعتبارسنجی ODS HTMLBlue و ایمنی در برابر XSS
    assert.ok(sc.sasOdsHtml?.includes('<!DOCTYPE html>'), 'سند کامل ODS HTMLBlue تولید شود');
    assert.ok(sc.sasOdsHtml?.includes('ODS HTMLBlue'), 'استایل ODS HTMLBlue موجود باشد');
    assert.ok(!sc.sasOdsHtml?.includes('<script>'), 'برچسب script خام نباید در ODS HTML وجود داشته باشد (محافظت XSS)');
    assert.ok(sc.sasOdsHtml?.includes('&lt;script&gt;'), 'کاراکترهای HTML باید escape شده باشند');
    assert.ok(!sc.sasOutput.includes('NaN') && !sc.sasOutput.includes('undefined'), `خروجی .lst برای ${m} نباید NaN/undefined داشته باشد`);
    assert.ok(!sc.sasOdsHtml?.includes('NaN') && !sc.sasOdsHtml?.includes('undefined'), `خروجی ODS HTML برای ${m} نباید NaN/undefined داشته باشد`);

    // بررسی اتحاد ریاضی PROC REG: F = t_slope^2
    const fMatch = sc.sasSections?.reg?.match(/Model\s+1\s+[\d.]+\s+[\d.]+\s+([\d.]+)/);
    const tMatch = sc.sasSections?.reg?.match(/Yield\s+1\s+[-.\d]+\s+[\d.]+\s+([-.\d]+)/);
    assert.ok(fMatch && tMatch, 'مقادیر F و t در PROC REG قابل استخراج باشند');
    const regF = Number(fMatch![1]);
    const regT = Number(tMatch![1]);
    assert.ok(Math.abs(regF - regT * regT) / Math.max(1, regF) < 0.01, `اتحاد F = t² در PROC REG برقرار باشد (F=${regF}, t²=${(regT * regT).toFixed(2)})`);
  }

  // ب) Split-Plot: بررسی خطای الف (block*mainPlot) و خطای ب (df=6) و SLICE
  const sp = SAMPLE_DATA.SPLIT_PLOT;
  const spFull = runLocalAnalysis({ data: sp.data, traits: ['Yield'], designType: DesignType.SPLIT_PLOT, config: sp.config, method: 'DUNCAN' });
  const spSas = spFull.softwareCode!.sasOutput;
  assert.ok(spSas.includes('Error                        6'), 'Error در Split-Plot باید خطای ب (df=6) باشد');
  assert.ok(spSas.includes('Tests of Hypotheses Using the Type III MS for block*mainPlot as an Error Term'), 'بخش آزمون با خطای الف در Split-Plot باشد');
  assert.ok(spSas.includes('85.23'), 'مقدار F عامل اصلی (85.23) بر مبنای خطای الف باید در خروجی SAS باشد');
  assert.ok(spSas.includes('Tests of Effect Slices'), 'بخش SLICE برای Split-Plot موجود باشد');
  assert.ok(!spSas.includes('NaN') && !spFull.softwareCode!.sasOdsHtml!.includes('NaN'));

  // ج) Subsampling CRD و RCBD: بررسی آزمون تیمار با خطای آزمایشی (نه نمونه‌برداری)
  const subCrd = CRD_SUBSAMPLING_SAMPLE;
  const subCrdFull = runLocalAnalysis({ data: subCrd.data, traits: ['Score'], designType: DesignType.CRD, config: subCrd.config, method: 'LSD' });
  const subCrdSas = subCrdFull.softwareCode!.sasOutput;
  assert.ok(subCrdSas.includes('Tests of Hypotheses Using the Type III MS for rep(trt) as an Error Term'), 'بخش آزمون با rep(trt) در CRD چندمشاهده‌ای باشد');
  assert.ok(subCrdSas.includes('13.72'), 'مقدار F تیمار (13.72) بر مبنای خطای آزمایشی در خروجی SAS باشد');

  const subRcbd = RCBD_SUBSAMPLING_SAMPLE;
  const subRcbdFull = runLocalAnalysis({ data: subRcbd.data, traits: ['WeightGain'], designType: DesignType.RCBD, config: subRcbd.config, method: 'DUNCAN' });
  const subRcbdSas = subRcbdFull.softwareCode!.sasOutput;
  assert.ok(subRcbdSas.includes('Tests of Hypotheses Using the Type III MS for block*trt as an Error Term'), 'بخش آزمون با block*trt در RCBD چندمشاهده‌ای باشد');
  assert.ok(subRcbdSas.includes('84.77'), 'مقدار F تیمار (84.77) بر مبنای خطای آزمایشی در خروجی SAS باشد');

  // د) بررسی ۵ طرح اصلی برای نبود NaN/undefined و وجود جداول کامل
  for (const [dt, ds] of [
    [DesignType.CRD, SAMPLE_DATA.CRD],
    [DesignType.RCBD, SAMPLE_DATA.RCBD],
    [DesignType.LSD, SAMPLE_DATA.LSD],
    [DesignType.FACTORIAL, SAMPLE_DATA.FACTORIAL],
    [DesignType.SPLIT_PLOT, SAMPLE_DATA.SPLIT_PLOT],
  ] as const) {
    const out = runLocalAnalysis({ data: ds.data, traits: ds.config.traits, designType: dt, config: ds.config, method: 'DUNCAN' });
    assert.ok(out.softwareCode?.sasOutput.includes('The GLM Procedure'), `GLM برای ${dt}`);
    assert.ok(out.softwareCode?.sasOdsHtml?.includes('sas-table'), `ODS HTML برای ${dt}`);
    assert.ok(!out.softwareCode?.sasOutput.includes('NaN'), `بدون NaN در .lst برای ${dt}`);
    assert.ok(!out.softwareCode?.sasOdsHtml?.includes('NaN'), `بدون NaN در HTML برای ${dt}`);
  }

  console.log('AUDIT_SAS94_ENGINE:', JSON.stringify({
    methodsTested: methods.length,
    multiTraitProcs: ['GLM', 'MEANS', 'HOVTEST=BARTLETT', 'UNIVARIATE', 'CORR', 'REG'],
    splitPlotCustomErrorVerified: true,
    subsamplingCrdRcbdVerified: true,
    xssEscapingVerified: true,
    allFiveDesignsClean: true,
  }));
});

