/**
 * tests/live_smoke.mjs
 * تست عملی زنده (Production Smoke & Security Audit) روی https://hsssn.ir/agri
 * بررسی همزمان SPA، فایل‌های بیلدشده، APIهای زنده، خروجی SAS 9.4، خروجی اکسل و قوانین امنیتی .htaccess
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';

const BASE = (process.env.LIVE_BASE_URL || 'https://hsssn.ir/agri').replace(/\/+$/, '');

test('زنده ۱: بارگذاری صفحه اصلی SPA و فایل‌های جدید JS/CSS با HTTP 200', async () => {
  const r = await fetch(`${BASE}/`);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.ok(html.includes('SmartAgri Analyze'), 'عنوان صفحه اصلی موجود باشد');
  const jsMatch = html.match(/src="(\/agri\/assets\/index-[a-z0-9]+\.js)"/i);
  const cssMatch = html.match(/href="(\/agri\/assets\/index-[a-z0-9]+\.css)"/i);
  assert.ok(jsMatch && cssMatch, 'ارجاع به باندل‌های JS و CSS در index.html موجود باشد');

  const origin = new URL(BASE).origin;
  const rJs = await fetch(`${origin}${jsMatch[1]}`, { method: 'HEAD' });
  const rCss = await fetch(`${origin}${cssMatch[1]}`, { method: 'HEAD' });
  assert.equal(rJs.status, 200, `فایل JS زنده باید 200 باشد (${jsMatch[1]})`);
  assert.equal(rCss.status, 200, `فایل CSS زنده باید 200 باشد (${cssMatch[1]})`);
});

test('زنده ۲: سلامت زیرساخت (/api/health) و پنل مدیریت باز (/api/admin/stats)', async () => {
  const rh = await fetch(`${BASE}/api/health`);
  assert.equal(rh.status, 200);
  const jh = await rh.json();
  assert.equal(jh.status, 'ok');
  assert.equal(jh.basePath, '/agri');
  assert.equal(jh.node, 'v22.24.0');

  const ra = await fetch(`${BASE}/api/admin/stats`);
  assert.equal(ra.status, 200);
  const ja = await ra.json();
  assert.equal(ja.success, true);
  assert.equal(ja.data.accessMode, 'open');
});

test('زنده ۳: پارس CSV روی سرور زنده (ارقام فارسی + جداکننده ; + خطای 400)', async () => {
  const rOk = await fetch(`${BASE}/api/analysis/parse-csv`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ csv: 'treatment;rep;Yield\n"تیمار، الف";۱;۱۲٫۵\n"تیمار، ب";۲;۱۸٫۰' }),
  });
  assert.equal(rOk.status, 200);
  const jOk = await rOk.json();
  assert.equal(jOk.data.delimiter, ';');
  assert.equal(jOk.data.rows[0].values.Yield, '12.5');
  assert.equal(jOk.data.rows[0].treatment, 'تیمار، الف');

  const rBad = await fetch(`${BASE}/api/analysis/parse-csv`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ csv: 'rep,Yield\n1,10\n2,12' }),
  });
  assert.equal(rBad.status, 400);
});

test('زنده ۴: اندپوینت دانلود خروجی SAS 9.4 (/api/export/sas) برای lst، html، sas و رد فرمت غیرمجاز', async () => {
  const rLst = await fetch(`${BASE}/api/export/sas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ format: 'lst', content: 'The SAS System\nThe GLM Procedure', filename: 'live_test' }),
  });
  assert.equal(rLst.status, 200);
  assert.ok((rLst.headers.get('content-disposition') || '').includes('live_test.lst'));
  assert.ok((await rLst.text()).includes('The GLM Procedure'));

  const rHtml = await fetch(`${BASE}/api/export/sas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ format: 'html', content: '<!DOCTYPE html><html><body>ODS HTMLBlue</body></html>', filename: 'live_ods' }),
  });
  assert.equal(rHtml.status, 200);
  assert.ok((rHtml.headers.get('content-type') || '').includes('text/html'));
  assert.ok((rHtml.headers.get('content-disposition') || '').includes('live_ods.html'));

  const rBad = await fetch(`${BASE}/api/export/sas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ format: 'exe', content: 'x' }),
  });
  assert.equal(rBad.status, 400);
});

test('زنده ۵: خروجی اکسل زنده شامل شیت «خروجی SAS 9.4» + دانلود فایل نمونه Split-Plot', async () => {
  const rEx = await fetch(`${BASE}/api/export/excel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      designTitle: 'CRD',
      config: { treatments: 2, replications: 2, traits: ['Yield'] },
      analysisResult: {
        traitStats: { Yield: { traitName: 'Yield', n: 4, mean: 15, stdDev: 3, variance: 9, cv: 20, min: 12, max: 18, skewness: 0, swW: 0.98, swPValue: 0.9, isNormal: true } },
        anovaResults: { Yield: { traitName: 'Yield', sources: [{ source: 'تیمار', df: 1, ss: 36, ms: 36, fCalc: 18, fTab05: 18.5, fTab01: 98.5, pValue: 0.051, significance: 'ns' }] } },
        postHocResults: {},
        softwareCode: { sasOutput: 'The SAS System\nThe GLM Procedure\nDependent Variable: Yield' },
      },
    }),
  });
  assert.equal(rEx.status, 200);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(Buffer.from(await rEx.arrayBuffer()));
  assert.ok(wb.getWorksheet('خروجی SAS 9.4'), 'شیت «خروجی SAS 9.4» در اکسل زنده موجود باشد');

  const rSample = await fetch(`${BASE}/api/export/sample/SPLIT_PLOT`);
  assert.equal(rSample.status, 200);
  const wb2 = new ExcelJS.Workbook();
  await wb2.xlsx.load(Buffer.from(await rSample.arrayBuffer()));
  assert.ok(wb2.getWorksheet('Data'), 'شیت Data در فایل نمونه Split-Plot موجود باشد');
});

test('زنده ۶: ممیزی سخت‌گیرانه امنیت .htaccess (403 برای فایل‌های حساس و 404 JSON برای مسیر ناشناخته API)', async () => {
  const forbiddenPaths = [
    '/.env',
    '/data/store.json',
    '/src/App.tsx',
    '/server.cjs',
    '/_archive/bak-20261211/',
    '/package.json',
  ];
  for (const p of forbiddenPaths) {
    const r = await fetch(`${BASE}${p}`);
    assert.equal(r.status, 403, `مسیر حساس ${p} باید 403 Forbidden برگرداند (دریافت‌شده: ${r.status})`);
  }

  const r404 = await fetch(`${BASE}/api/nonexistent-endpoint-audit`);
  assert.equal(r404.status, 404);
  const j404 = await r404.json();
  assert.equal(j404.success, false);
});
