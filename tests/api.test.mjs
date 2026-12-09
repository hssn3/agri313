/**
 * tests/api.test.mjs — تست یکپارچهٔ بک‌اند (Express) + سیستم فروش و توکن دانشجویی
 * اجرای درون‌پروسسی (بدون spawn فرزند و سازگار با محدودیت CloudLinux LVE)
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const TEST_DATA_DIR = path.resolve('tmp/test-api-data');
fs.rmSync(TEST_DATA_DIR, { recursive: true, force: true });
fs.mkdirSync(TEST_DATA_DIR, { recursive: true });

process.env.NO_LISTEN = '1';
process.env.BASE_PATH = '';
process.env.DATA_DIR = TEST_DATA_DIR;
process.env.ADMIN_TOKEN = 'TestAdminToken_313';
process.env.JWT_SECRET = 'TestJwtSecret_313';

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

test('خروجی اکسل از نتیجهٔ تحلیل', async () => {
  const payload = {
    designTitle: 'CRD',
    config: { treatments: 2, replications: 2, traits: ['Yield'] },
    analysisResult: {
      traitStats: { Yield: { traitName: 'Yield', n: 4, mean: 11.5, variance: 2.33, stdDev: 1.53, cv: 13.3, skewness: 0, kurtosis: -1, min: 10, max: 13.5, swW: 0.9, swPValue: 0.4, isNormal: true } },
      anovaResults: { Yield: { traitName: 'Yield', sources: [{ source: 'تیمار', df: 1, ss: 6.1, ms: 6.1, fCalc: 2.6, fTab05: 6.6, fTab01: 21.2, significance: 'ns', pValue: 0.25 }, { source: 'خطا', df: 2, ss: 4.7, ms: 2.35, fCalc: 0, fTab05: 0, fTab01: 0, significance: 'ns', pValue: 1 }] } },
      postHocResults: { Yield: { traitName: 'Yield', method: 'DUNCAN', groups: [{ name: 'T2', mean: 12.75, letter: 'a' }, { name: 'T1', mean: 10.5, letter: 'a' }], isSignificant: false, mse: 2.35, dfE: 2 } },
      correlationMatrix: { traits: ['Yield'], matrix: { Yield: { Yield: { r: 1, significance: 'ns', pValue: 1 } } } },
    },
  };
  const r = await post('/api/export/excel', payload);
  const buf = Buffer.from(await r.arrayBuffer());
  assert.equal(r.status, 200);
  assert.equal(buf.slice(0, 2).toString('hex'), '504b');
});

test('مدیریت کاربران: بدون توکن باید بسته باشد', async () => {
  const r = await fetch(`${BASE}/api/admin/users`, { method: 'DELETE' });
  assert.ok([401, 403, 503].includes(r.status), `DELETE /api/admin/users بدون توکن → ${r.status}`);
});

test('مسیر ناشناختهٔ API باید 404 JSON بدهد نه HTML', async () => {
  const r = await fetch(`${BASE}/api/does-not-exist`);
  assert.equal(r.status, 404);
});

test('CORS: با credentials نباید * برگردد', async () => {
  const r = await fetch(`${BASE}/api/health`, { headers: { Origin: 'https://example.com' } });
  const acao = r.headers.get('access-control-allow-origin');
  const acac = r.headers.get('access-control-allow-credentials');
  assert.ok(!(acao === '*' && acac === 'true'));
});

test('سیستم تجاری توکن دانشجویی: ثبت‌نام، کسر توکن، تولید کد لایسنس توسط ادمین و شارژ', async () => {
  const adminHdr = { Authorization: 'Bearer TestAdminToken_313' };

  // ۱) بدون ورود، مصرف توکن در حالت token باید 401 برگرداند
  const unauthRes = await post('/api/auth/consume', { action: 'analysis' });
  assert.equal(unauthRes.status, 401);

  // ۲) ثبت‌نام دانشجو و دریافت ۳ توکن هدیه
  const regRes = await post('/api/auth/register', {
    name: 'زهرا محمدی',
    email: 'zahra@ut.ac.ir',
    password: 'pass1234',
  });
  const regJson = await regRes.json();
  assert.equal(regRes.status, 200);
  assert.equal(regJson.data.user.tokensRemaining, 3);
  const studentToken = regJson.data.token;

  // ۳) مصرف ۱ توکن هنگام تحلیل داده شخصی
  const c1 = await post('/api/auth/consume', { action: 'analysis' }, { Authorization: `Bearer ${studentToken}` });
  const c1Json = await c1.json();
  assert.equal(c1.status, 200);
  assert.equal(c1Json.data.user.tokensRemaining, 2);

  // ۴) تولید کد توکن ۱۵ تایی توسط مدیر
  const vRes = await post('/api/admin/vouchers', { count: 1, tokens: 15, label: 'بسته تست' }, adminHdr);
  const vJson = await vRes.json();
  assert.equal(vRes.status, 200);
  const code = vJson.data[0].code;
  assert.ok(code.startsWith('AGRI-'));

  // ۵) شارژ حساب دانشجو با کد لایسنس
  const rdm = await post('/api/auth/redeem', { code }, { Authorization: `Bearer ${studentToken}` });
  const rdmJson = await rdm.json();
  assert.equal(rdm.status, 200);
  assert.equal(rdmJson.data.user.tokensRemaining, 17);

  // ۶) بررسی آمار پنل مدیریت
  const stRes = await fetch(`${BASE}/api/admin/stats`, { headers: adminHdr });
  const stJson = await stRes.json();
  assert.equal(stJson.data.totalUsers, 1);
  assert.equal(stJson.data.totalTokensUsed, 1);
  assert.equal(stJson.data.systemVersion, '2.0.0');
});
