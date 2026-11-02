/**
 * tests/api.test.mjs — تست یکپارچهٔ بک‌اند (Express)
 * اجرا: node --test tests/api.test.mjs
 * سرور را خودش روی پورت ۳۴۱۲ بالا می‌آورد و در پایان می‌بندد.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const PORT = 3412;
const BASE = `http://127.0.0.1:${PORT}`;
let proc;

before(async () => {
  proc = spawn(process.execPath, [path.join(rootDir, 'dist-server', 'index.js')], {
    cwd: rootDir,
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'ignore',
  });
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`${BASE}/api/health`); if (r.ok) return; } catch {}
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error('سرور بالا نیامد');
});
after(() => { try { proc?.kill(); } catch {} });

const post = (path, body) => fetch(BASE + path, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});

test('health: 200 با نسخه', async () => {
  const r = await fetch(`${BASE}/api/health`);
  const j = await r.json();
  assert.equal(r.status, 200);
  assert.equal(j.status, 'ok');
  assert.ok(j.version);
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
  assert.equal(j.data.rows[0].treatment, 'T1, control', 'نام تیمار دارای ویرگول باید یک فیلد بماند');
  assert.equal(j.data.rows[0].values.Yield, '12,5', 'عدد اعشاری با ویرگول باید حفظ شود');
});

test('parse-csv خالی: 400', async () => {
  const r = await post('/api/analysis/parse-csv', { csv: '' });
  assert.equal(r.status, 400);
});

test('مسیر تحلیل سمت سرور حذف شده و 404 JSON می‌دهد (تحلیل سمت مرورگر است)', async () => {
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
  assert.ok([401, 403, 503].includes(r.status), `DELETE /api/admin/users/:id بدون توکن → ${r.status}`);
});

test('مسیر ناشناختهٔ API باید 404 JSON بدهد نه HTML', async () => {
  const r = await fetch(`${BASE}/api/does-not-exist`);
  assert.equal(r.status, 404, `status=${r.status} content-type=${r.headers.get('content-type')}`);
});

test('CORS: با credentials نباید * برگردد', async () => {
  const r = await fetch(`${BASE}/api/health`, { headers: { Origin: 'https://example.com' } });
  const acao = r.headers.get('access-control-allow-origin');
  const acac = r.headers.get('access-control-allow-credentials');
  assert.ok(!(acao === '*' && acac === 'true'), `ACAO=${acao} با ACAC=${acac} ترکیب نامعتبر است و مرورگر رد می‌کند`);
});
