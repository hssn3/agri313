#!/usr/bin/env node
/**
 * اجرای تست‌ها با خروجی خلاصه: فقط شکست‌ها و جمع‌بندی نهایی چاپ می‌شود.
 * استفاده: node scripts/test-quiet.mjs [فایل‌های تست...]
 */
const origWrite = process.stdout.write.bind(process.stdout);
process.stdout.write = (chunk, ...rest) => {
  const text = String(chunk);
  const keep = text
    .split('\n')
    .filter((l) => /^not ok/.test(l) || /^# (tests|pass|fail|cancelled|skipped)/.test(l) || /^\s+(error|failureType|expected|actual):/.test(l));
  if (keep.length) origWrite(keep.join('\n') + '\n');
  return true;
};
if (process.argv.length <= 2) {
  process.argv.push(
    'tests/engine.test.ts',
    'tests/peighambari_book.test.ts',
    'tests/science.test.ts',
    'tests/tutor.test.ts',
    'tests/comprehensive.test.ts'
  );
}
await import('./run-ts-tests.mjs');