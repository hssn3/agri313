/**
 * tests/api.test.mjs — تست یکپارچهٔ بک‌اند (Express) + سیستم دسترسی آزاد و تجاری توکن دانشجویی
 * اجرای درون‌پروسسی (بدون spawn فرزند و سازگار با محدودیت CloudLinux LVE)
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';

const TEST_DATA_DIR = path.resolve('tmp/test-api-data');
fs.rmSync(TEST_DATA_DIR, { recursive: true, force: true });
fs.mkdirSync(TEST_DATA_DIR, { recursive: true });

process.env.NO_LISTEN = '1';
process.env.BASE_PATH = '';
process.env.DATA_DIR = TEST_DATA_DIR;
process.env.ADMIN_TOKEN = 'TestAdminToken_313';
process.env.JWT_SECRET = 'TestJwtSecret_SmartAgri_2026';

const { default: app } = await import('../dist-server/index.js');

let server;
let BASE = '';

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      BASE = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  fs.rmSync(TEST_DATA_DIR, { recursive: true, force: true });
});

const post = (p, body, headers = {}) =>
  fetch(BASE + p, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });

const patch = (p, body, headers = {}) =>
  fetch(BASE + p, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });

test('health: 200 با نسخه 2.0.0', async () => {
  const r = await fetch(`${BASE}/api/health`);
  const j = await r.json();
  assert.equal(r.status, 200);
  assert.equal(j.status, 'ok');
  assert.equal(j.version, '2.0.0');
});

test('parse-csv با LF', async () => {
  const r = await post('/api/analysis/parse-csv', { csv: 'rep,treatment,Yield\n1,T1,10\n1,T2,12\n2,T1,11\n2,T2,13.5' });
  const j = await r.json();
  assert.equal(r.status, 200);
  assert.equal(j.data.rows.length, 4);
  assert.equal(j.data.rows[3].values.Yield, '13.5');
});

test('parse-csv با CRLF (خروجی اکسل ویندوز)', async () => {
  const r = await post('/api/analysis/parse-csv', { csv: 'rep,treatment,Yield\r\n1,T1,10\r\n1,T2,12' });
  const j = await r.json();
  assert.equal(j.data.rows.length, 2);
  assert.equal(j.data.rows[0].values.Yield, '10');
});

test('parse-csv با BOM', async () => {
  const r = await post('/api/analysis/parse-csv', { csv: '\uFEFFrep,treatment,Yield\n1,T1,10' });
  const j = await r.json();
  assert.equal(j.data.rows.length, 1);
  assert.deepEqual(j.data.headers, ['rep', 'treatment', 'Yield']);
});

test('parse-csv با فیلد داخل گیومه و ویرگول', async () => {
  const r = await post('/api/analysis/parse-csv', { csv: 'rep,treatment,Yield\n1,"T1, control","12,5"' });
  const j = await r.json();
  assert.equal(j.data.rows[0].treatment, 'T1, control');
  assert.equal(j.data.rows[0].values.Yield, '12,5');
});

test('parse-csv با ارقام فارسی، ممیز فارسی (٫)، ستون sample و خطوط خالی انتهایی', async () => {
  const r = await post('/api/analysis/parse-csv', {
    csv: '\uFEFFrep,treatment,sample,Yield\r\n۱,تیمار الف,۱,۱۲٫۵\r\n۱,تیمار الف,۲,۱۳٫۲\r\n\r\n',
  });
  const j = await r.json();
  assert.equal(r.status, 200);
  assert.equal(j.data.rows.length, 2);
  assert.equal(j.data.rows[0].rep, 1);
  assert.equal(j.data.rows[0].sample, 1);
  assert.equal(j.data.rows[0].values.Yield, '12.5');
  assert.equal(j.data.rows[1].sample, 2);
  assert.equal(j.data.rows[1].values.Yield, '13.2');
});

test('parse-csv خالی: 400', async () => {
  const r = await post('/api/analysis/parse-csv', { csv: '' });
  assert.equal(r.status, 400);
});

test('مسیر تحلیل سمت سرور حذف شده و 404 JSON می‌دهد', async () => {
  const r = await post('/api/analysis/run', { designType: 'CRD' });
  assert.equal(r.status, 404);
  assert.match(r.headers.get('content-type') || '', /application\/json/);
});

test('دانلود فایل نمونهٔ اکسل برای هر ۵ طرح', async () => {
  for (const d of ['CRD', 'RCBD', 'LSD', 'FACTORIAL', 'SPLIT_PLOT']) {
    const r = await fetch(`${BASE}/api/export/sample/${d}`);
    const buf = Buffer.from(await r.arrayBuffer());
    assert.equal(r.status, 200, `${d}: status ${r.status}`);
    assert.equal(buf.slice(0, 2).toString('hex'), '504b', `${d}: فایل xlsx معتبر نیست`);
    assert.ok(buf.length > 3000, `${d}: حجم ${buf.length} خیلی کم است`);
  }
});

test('خروجی اکسل جامع از نتیجهٔ تحلیل (شامل ANOVA، PostHoc، برش اثر متقابل و منحنی پاسخ)', async () => {
  const payload = {
    designTitle: 'Split-Plot',
    config: { treatments: 6, replications: 3, traits: ['Yield', 'Height'] },
    analysisResult: {
      traitStats: {
        Yield: { traitName: 'Yield', n: 18, mean: 15.56, variance: 20.14, stdDev: 4.49, cv: 28.8, skewness: 0, kurtosis: -1, min: 10, max: 24, swW: 0.94, swPValue: 0.35, isNormal: true },
      },
      bartlettResults: {
        Yield: { traitName: 'Yield', chiSquare: 1.42, df: 5, chiTab05: 11.07, chiTab01: 15.09, pValue: 0.922, correctionFactor: 1.05, pooledVariance: 0.52, isHomogeneous: true, significance: 'ns', basis: 'block-adjusted', groups: [], note: 'همگن' },
      },
      anovaResults: {
        Yield: {
          traitName: 'Yield', cf: 4355.56, grandMean: 15.56, cv: 4.01, cvA: 5.46, cvB: 4.01,
          splitPlotSE: [{ label: 'مقایسه A', formula: '√(2·MS_Ea/rb)', seDiff: 0.4907, lsd05: 1.3623, dfLabel: 'df_Ea = 4' }],
          sources: [
            { source: 'عامل اصلی A', df: 2, ss: 123.11, ms: 61.56, fCalc: 85.23, fTab05: 6.94, fTab01: 18.0, significance: '**', pValue: 0.0005, ems: 'σ_a² + rb·σ_A²' },
            { source: 'خطای الف (Error a)', df: 4, ss: 2.89, ms: 0.722, fCalc: 0, fTab05: 0, fTab01: 0, significance: 'ns', pValue: 1, ems: 'σ_a²' },
            { source: 'خطای ب (Error b)', df: 6, ss: 2.33, ms: 0.389, fCalc: 0, fTab05: 0, fTab01: 0, significance: 'ns', pValue: 1, ems: 'σ_b²' },
          ],
        },
      },
      postHocResults: {
        Yield: { traitName: 'Yield', method: 'DUNCAN', criticalValue: 1.25, groups: [{ name: 'a2b2', mean: 23, letter: 'a' }, { name: 'a1b1', mean: 11, letter: 'b' }], isSignificant: true, mse: 0.389, dfE: 6 },
      },
      interactionSlices: {
        Yield: [{ factorLevel: 'اثر B در A=1', df: 1, ss: 96, ms: 96, fCalc: 246.8, pValue: 0.00001, significance: '**' }],
      },
      correlationMatrix: { traits: ['Yield', 'Height'], matrix: { Yield: { Yield: { r: 1, significance: 'ns', pValue: 0 }, Height: { r: 0.85, significance: '**', pValue: 0.001 } }, Height: { Yield: { r: 0.85, significance: '**', pValue: 0.001 }, Height: { r: 1, significance: 'ns', pValue: 0 } } } },
      regressionResults: [{ independentTrait: 'Yield', dependentTrait: 'Height', slope: 2.1, intercept: 10.5, rSquare: 0.72, equation: 'ŷ = 10.5 + 2.1x' }],
      polynomialResponses: [{ independentTrait: 'Yield', dependentTrait: 'Height', a: 5, b: 3, c: -0.05, rSquare: 0.88, equation: 'ŷ = 5 + 3x - 0.05x²', optimalX: 30, optimalY: 50, optimalType: 'max' }],
    },
  };
  const r = await post('/api/export/excel', payload);
  const buf = Buffer.from(await r.arrayBuffer());
  assert.equal(r.status, 200);
  assert.equal(buf.slice(0, 2).toString('hex'), '504b');
  assert.ok(buf.length > 5000, `حجم فایل اکسل جامع باید بیش از 5KB باشد: ${buf.length}`);

  // بازخوانی واقعی فایل Excel تولیدشده با ExcelJS و بررسی کامل ۵ شیت و نبود NaN/undefined
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  const names = wb.worksheets.map(ws => ws.name);
  assert.deepEqual(names, [
    'آمار توصیفی',
    'تجزیه واریانس (ANOVA)',
    'مقایسه میانگین',
    'اثرات ساده و خطاهای استاندارد',
    'همبستگی و رگرسیون',
  ]);
  let hasBartlett = false;
  let hasAnovaSig = false;
  wb.worksheets.forEach(ws => {
    ws.eachRow(row => {
      row.eachCell(cell => {
        const txt = String(cell.value ?? '');
        assert.ok(!/\b(NaN|undefined|Infinity)\b/.test(txt), `مقدار خراب در شیت ${ws.name}: ${txt}`);
        if (txt.includes('آزمون بارتلت')) hasBartlett = true;
        if (txt === 'عامل اصلی A') hasAnovaSig = true;
      });
    });
  });
  assert.ok(hasBartlett, 'شیت اول اکسل باید بخش آزمون بارتلت را داشته باشد');
  assert.ok(hasAnovaSig, 'شیت ANOVA باید منابع تغییرات واقعی را داشته باشد');
});

test('مدیریت کاربران حذف شده: مسیر /api/admin/users با 410 JSON پاسخ می‌دهد و آمار 200 است', async () => {
  const delRes = await fetch(`${BASE}/api/admin/users`, { method: 'DELETE' });
  assert.equal(delRes.status, 410);
  const delJson = await delRes.json();
  assert.equal(delJson.success, false);

  const statsRes = await fetch(`${BASE}/api/admin/stats`);
  assert.equal(statsRes.status, 200);
  const statsJson = await statsRes.json();
  assert.equal(statsJson.success, true);
  assert.equal(statsJson.data.accessMode, 'open');
});

test('شمارندهٔ تحلیل‌ها مستقل از توکن افزایش می‌یابد', async () => {
  const beforeRes = await fetch(`${BASE}/api/admin/stats`);
  const beforeJson = await beforeRes.json();
  const before = beforeJson.data.totalAnalyses;

  const recordRes = await post('/api/stats/analysis', {});
  const recordJson = await recordRes.json();
  assert.equal(recordRes.status, 200);
  assert.equal(recordJson.data.totalAnalyses, before + 1);

  const afterRes = await fetch(`${BASE}/api/admin/stats`);
  const afterJson = await afterRes.json();
  assert.equal(afterJson.data.totalAnalyses, before + 1);
});

test('تنظیمات دسترسی را روی open ثابت نگه می‌دارد و مقادیر توکن را صفر گزارش می‌کند', async () => {
  const r = await patch('/api/admin/settings', {
    accessMode: 'token',
    trialTokens: 999999,
    tokenCostAnalysis: 10,
    tokenCostExcel: 10,
    supportContact: 'آزمایش',
  });
  assert.equal(r.status, 200);
  const updated = await r.json();
  assert.equal(updated.data.accessMode, 'open');

  const statsRes = await fetch(`${BASE}/api/admin/stats`);
  const stats = await statsRes.json();
  assert.equal(stats.data.accessMode, 'open');
  assert.equal(stats.data.trialTokens, 0);
  assert.equal(stats.data.tokenCostAnalysis, 0);
  assert.equal(stats.data.tokenCostExcel, 0);
});

test('مسیر ناشناختهٔ API باید 404 JSON بدهد نه HTML', async () => {
  const r = await fetch(`${BASE}/api/does-not-exist`);
  assert.equal(r.status, 404);
  assert.match(r.headers.get('content-type') || '', /application\/json/);
});

test('CORS: با credentials نباید * برگردد', async () => {
  const r = await fetch(`${BASE}/api/health`, { headers: { Origin: 'https://example.com' } });
  const acao = r.headers.get('access-control-allow-origin');
  const acac = r.headers.get('access-control-allow-credentials');
  assert.ok(!(acao === '*' && acac === 'true'));
});

test('سیستم توکن حذف شده: ثبت‌نام، ورود، رهایی و مصرف توکن غیرفعال‌اند و توکنی کسر نمی‌شود', async () => {
  const reg = await post('/api/auth/register', { name: 'تست', email: 'test@example.com' });
  assert.equal(reg.status, 410);
  const login = await post('/api/auth/login', { email: 'test@example.com' });
  assert.equal(login.status, 410);
  const redeem = await post('/api/auth/redeem', { code: 'AGRI-TEST' });
  assert.equal(redeem.status, 410);
  const consume = await post('/api/auth/consume', { action: 'analysis' });
  assert.equal(consume.status, 200);
  const j = await consume.json();
  assert.equal(j.data.consumed, 0);
});

test.skip('[حذف‌شده در مرحله ۱] چرخه قدیمی سیستم توکن دانشجویی (ثبت‌نام، کسر توکن، کد لایسنس و شارژ)', async () => {
  // ۰) در حالت پیش‌فرض (open)، مصرف تحلیل بدون ورود مجاز است
  const openConsume = await post('/api/auth/consume', { action: 'analysis' });
  assert.equal(openConsume.status, 200);
  const openJson = await openConsume.json();
  assert.equal(openJson.data.consumed, 0);

  // ۱) تغییر وضعیت به حالت token از طریق پنل مدیریت
  const modeRes = await patch('/api/admin/settings', {
    accessMode: 'token',
    trialTokens: 3,
    tokenCostAnalysis: 1,
    tokenCostExcel: 1,
  });
  assert.equal(modeRes.status, 200);

  // ۲) در حالت token بدون ورود، مصرف توکن باید 401 برگرداند
  const unauthRes = await post('/api/auth/consume', { action: 'analysis' });
  assert.equal(unauthRes.status, 401);

  // ۳) ثبت‌نام دانشجو و دریافت ۳ توکن هدیه
  const regRes = await post('/api/auth/register', {
    name: 'زهرا محمدی',
    email: 'zahra@ut.ac.ir',
    password: 'StudentPass_2026',
  });
  const regJson = await regRes.json();
  assert.equal(regRes.status, 200);
  assert.equal(regJson.data.user.tokensRemaining, 3);
  const studentToken = regJson.data.token;

  // ۴) مصرف ۱ توکن هنگام تحلیل داده شخصی
  const c1 = await post('/api/auth/consume', { action: 'analysis' }, { Authorization: `Bearer ${studentToken}` });
  const c1Json = await c1.json();
  assert.equal(c1.status, 200);
  assert.equal(c1Json.data.user.tokensRemaining, 2);

  // ۵) تولید کد توکن ۱۵ تایی توسط مدیر
  const vRes = await post('/api/admin/vouchers', { count: 1, tokens: 15, label: 'بسته تست' });
  const vJson = await vRes.json();
  assert.equal(vRes.status, 200);
  const code = vJson.data[0].code;
  assert.ok(code.startsWith('AGRI-'));

  // ۶) شارژ حساب دانشجو با کد لایسنس
  const rdm = await post('/api/auth/redeem', { code }, { Authorization: `Bearer ${studentToken}` });
  const rdmJson = await rdm.json();
  assert.equal(rdm.status, 200);
  assert.equal(rdmJson.data.user.tokensRemaining, 17);

  // ۷) بررسی آمار پنل مدیریت
  const stRes = await fetch(`${BASE}/api/admin/stats`);
  const stJson = await stRes.json();
  assert.equal(stJson.data.totalUsers, 1);
  assert.equal(stJson.data.totalTokensUsed, 1);
  assert.equal(stJson.data.systemVersion, '2.0.0');
});

test('قفل پنل مدیریت با REQUIRE_ADMIN_AUTH=true و ADMIN_TOKEN (401 بدون رمز، 200 با رمز صحیح)', async () => {
  const prev = process.env.REQUIRE_ADMIN_AUTH;
  process.env.REQUIRE_ADMIN_AUTH = 'true';
  try {
    const rNoAuth = await fetch(`${BASE}/api/admin/stats`);
    assert.equal(rNoAuth.status, 401);

    const rWrong = await fetch(`${BASE}/api/admin/stats`, {
      headers: { Authorization: 'Bearer WrongToken' },
    });
    assert.equal(rWrong.status, 401);

    const rOk = await fetch(`${BASE}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${process.env.ADMIN_TOKEN}` },
    });
    assert.equal(rOk.status, 200);
    const j = await rOk.json();
    assert.equal(j.success, true);
  } finally {
    if (prev === undefined) delete process.env.REQUIRE_ADMIN_AUTH;
    else process.env.REQUIRE_ADMIN_AUTH = prev;
  }
});

test('دانلود خروجی SAS 9.4 از /api/export/sas (فرمت‌های lst، html و sas + رد ورودی نامعتبر)', async () => {
  const rLst = await fetch(`${BASE}/api/export/sas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ format: 'lst', content: 'The SAS System\nThe GLM Procedure', filename: 'audit_test' }),
  });
  assert.equal(rLst.status, 200);
  assert.ok((rLst.headers.get('content-type') || '').includes('text/plain'));
  assert.ok((rLst.headers.get('content-disposition') || '').includes('audit_test.lst'));
  assert.ok((await rLst.text()).includes('The GLM Procedure'));

  const rHtml = await fetch(`${BASE}/api/export/sas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ format: 'html', content: '<!DOCTYPE html><html><body>SAS ODS</body></html>', filename: 'ods_report' }),
  });
  assert.equal(rHtml.status, 200);
  assert.ok((rHtml.headers.get('content-type') || '').includes('text/html'));
  assert.ok((rHtml.headers.get('content-disposition') || '').includes('ods_report.html'));

  const rBadFmt = await fetch(`${BASE}/api/export/sas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ format: 'exe', content: 'abc' }),
  });
  assert.equal(rBadFmt.status, 400);

  const rEmpty = await fetch(`${BASE}/api/export/sas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ format: 'lst', content: '   ' }),
  });
  assert.equal(rEmpty.status, 400);
});

test('خروجی اکسل شامل شیت اختصاصی «خروجی SAS 9.4» در صورت ارسال softwareCode.sasOutput', async () => {
  const ExcelJS = (await import('exceljs')).default;
  const r = await fetch(`${BASE}/api/export/excel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      designTitle: 'CRD',
      config: { treatments: 3, replications: 3, traits: ['Yield'] },
      analysisResult: {
        traitStats: { Yield: { traitName: 'Yield', n: 9, mean: 18, stdDev: 5.4, variance: 30, cv: 30, min: 10, max: 26, skewness: 0, swW: 0.96, swPValue: 0.8, isNormal: true } },
        anovaResults: { Yield: { traitName: 'Yield', sources: [{ source: 'تیمار', df: 2, ss: 216, ms: 108, fCalc: 27, fTab05: 5.14, fTab01: 10.92, pValue: 0.001, significance: '**' }] } },
        postHocResults: {},
        softwareCode: { sasOutput: 'The SAS System\nThe GLM Procedure\nDependent Variable: Yield' },
      },
    }),
  });
  assert.equal(r.status, 200);
  const buf = Buffer.from(await r.arrayBuffer());
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  const sasSheet = wb.getWorksheet('خروجی SAS 9.4');
  assert.ok(sasSheet, 'شیت «خروجی SAS 9.4» باید در فایل اکسل ساخته شده باشد');
  assert.ok(sasSheet.rowCount >= 4, 'شیت خروجی SAS باید سطرهای خروجی را شامل شود');
});

