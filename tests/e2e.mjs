/**
 * tests/e2e.mjs — تست انتها-به-انتها روی مرورگر واقعی (Chrome + puppeteer-core)
 * پیش‌نیاز: npm i puppeteer-core --no-save
 * سرویس: سرور روی http://127.0.0.1:3111 باید بالا باشد
 * اجرا: node tests/e2e.mjs
 */
import puppeteer from 'puppeteer-core';
import fs from 'fs';

const BASE = process.env.E2E_BASE || 'http://127.0.0.1:3111';
const OUT = process.env.E2E_OUT || 'shots';
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

const DESIGNS = [
  { key: 'CRD', card: 0, nums: [4, 4], expectSources: ['تیمار', 'خطا', 'کل'] },
  { key: 'RCBD', card: 1, nums: [5, 4], expectSources: ['تیمار', 'بلوک', 'خطا', 'کل'] },
  { key: 'LSD', card: 2, nums: [4], expectSources: ['تیمار', 'ردیف', 'ستون', 'خطا', 'کل'] },
  { key: 'FACTORIAL', card: 3, nums: [2, 3, 3], expectSources: ['فاکتور A', 'فاکتور B', 'A×B', 'خطا', 'کل'] },
  { key: 'SPLIT_PLOT', card: 4, nums: [2, 3, 3], expectSources: ['فاکتور اصلی', 'خطای الف', 'فاکتور فرعی', 'خطای ب', 'کل'] },
];

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new', args: ['--no-sandbox'], defaultViewport: { width: 1360, height: 1100 },
});
const results = [];

for (const d of DESIGNS) {
  const page = await browser.newPage();
  page.on('dialog', d => d.accept());
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto(BASE, { waitUntil: 'networkidle2' });
  await sleep(500);

  await page.evaluate((i) => [...document.querySelectorAll('div')].filter(x => x.className.includes('cursor-pointer'))[i].click(), d.card);
  await sleep(350);

  await page.evaluate((vals) => {
    const inputs = [...document.querySelectorAll('input[type=number]')];
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    vals.forEach((v, i) => { if (inputs[i]) { set.call(inputs[i], String(v)); inputs[i].dispatchEvent(new Event('input', { bubbles: true })); } });
  }, d.nums);

  await page.evaluate(() => {
    const el = [...document.querySelectorAll('input')].find(i => (i.placeholder || '').includes('نام صفت'));
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    set.call(el, 'Yield'); el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await sleep(120);
  await page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.innerText.includes('افزودن')).click());
  await sleep(200);

  await page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.innerText.includes('تولید جدول داده')).click());
  await sleep(400);
  await page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.innerText.includes('تولید داده نمونه')).click());
  await sleep(450);
  const rowsInTable = await page.evaluate(() => document.querySelectorAll('tbody tr').length);

  await page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.innerText.includes('شروع تحلیل')).click());
  await sleep(400);
  await page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.innerText.includes('اجرای تحلیل')).click());
  await sleep(700);

  await page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.innerText.includes('تجزیه واریانس')).click());
  await sleep(350);
  const anova = await page.evaluate(() => {
    const table = document.querySelector('table');
    if (!table) return { sources: [], rows: 0 };
    const trs = [...table.querySelectorAll('tbody tr')];
    return {
      rows: trs.length,
      sources: trs.map(tr => [...tr.querySelectorAll('td')].map(td => td.innerText.trim())),
    };
  });
  await page.screenshot({ path: `${OUT}/e2e-${d.key}.png` });

  await page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.innerText.includes('مقایسه میانگین')).click());
  await sleep(350);
  const letters = await page.evaluate(() => {
    const t = document.querySelector('table');
    if (!t) return [];
    return [...t.querySelectorAll('tbody tr')].map(tr => [...tr.querySelectorAll('td')].slice(0, 4).map(td => td.innerText.trim()));
  });

  // تب آموزش و تفسیر
  await page.evaluate(() => [...document.querySelectorAll('button')].find(b => (b.innerText || '').includes('آموزش'))?.click());
  await sleep(600);
  const tutor = await page.evaluate(() => ({
    len: document.body.innerText.length,
    hasReport: document.body.innerText.includes('گزارش آموزشی'),
    hasFormula: document.body.innerText.includes('جای‌گذاری فرمول'),
  }));
  await page.screenshot({ path: `${OUT}/e2e-${d.key}-tutor.png` });

  const srcNames = anova.sources.map(r => r[0]);
  const missing = d.expectSources.filter(s => !srcNames.some(x => x.includes(s)));
  const fValues = anova.sources.map(r => parseFloat(r[4])).filter(Number.isFinite);

  results.push({
    design: d.key,
    dataRows: rowsInTable,
    anovaRows: anova.rows,
    sources: srcNames,
    missingSources: missing,
    maxF: Math.max(...fValues, 0),
    comparison: letters,
    tutor,
    errors,
  });
  await page.close();
}

await browser.close();

let bad = 0;
for (const r of results) {
  const ok = r.missingSources.length === 0 && r.maxF > 0 && r.comparison.length > 0 && r.errors.length === 0 && r.tutor?.hasReport;
  if (!ok) bad++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${r.design.padEnd(11)} rows=${String(r.dataRows).padStart(2)} anovaRows=${r.anovaRows} maxF=${r.maxF.toFixed(2)} groups=${r.comparison.length} missing=${JSON.stringify(r.missingSources)} errors=${r.errors.length}`);
  console.log(`     ${r.comparison.map(c => c[1] + ':' + c[3]).join('  ')}`);
  console.log(`     آموزش: ${r.tutor?.hasReport ? 'OK' : 'MISSING'} · فرمول: ${r.tutor?.hasFormula ? 'OK' : '—'} · طول متن ${r.tutor?.len}`);
}
console.log(`\nSUMMARY ${results.length - bad}/${results.length} designs OK`);
fs.writeFileSync('tests/e2e.out.json', JSON.stringify(results, null, 1));
process.exit(bad ? 1 : 0);
