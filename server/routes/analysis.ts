/**
 * routes/analysis.ts — اندپوینت‌های کمکی
 * محاسبات اصلی client-side انجام می‌شود (localEngine.ts)؛ این route فقط CSV را می‌خواند.
 */
import { Router, type Request, type Response } from 'express';

const router = Router();

const RESERVED = new Set(['rep', 'treatment', 'row', 'col', 'factora', 'factorb', 'sample', 'obs', 'subsample']);

/**
 * پارس CSV مطابق RFC 4180: پشتیبانی از فیلدهای داخل گیومه، "," داخل فیلد،
 * گیومهٔ دوتایی ("") و خط‌پایان‌های LF/CRLF.
 */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += ch;
      continue;
    }
    if (ch === '"') { inQuotes = true; continue; }
    if (ch === ',') { row.push(field); field = ''; continue; }
    if (ch === '\r') continue;
    if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; continue; }
    field += ch;
  }
  if (field.length > 0 || row.length > 0) { row.push(field); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim() !== ''));
}

/**
 * POST /api/analysis/parse-csv
 * Body: { csv: string }
 * Returns: { rows, headers }
 */
router.post('/parse-csv', (req: Request, res: Response) => {
  try {
    const { csv } = req.body as { csv?: string };
    if (!csv || typeof csv !== 'string') {
      res.status(400).json({ success: false, error: 'دادهٔ CSV ارسال نشده.' });
      return;
    }
    const table = parseCsv(csv);
    if (table.length < 2) {
      res.status(400).json({ success: false, error: 'فایل CSV خالی است یا فقط سرستون دارد.' });
      return;
    }

    const headers = table[0].map(h => h.trim());
    const lower = headers.map(h => h.toLowerCase());
    const idxOf = (key: string) => lower.indexOf(key);
    const normDigits = (s: string) => s
      .replace(/[۰-۹]/g, ch => String(ch.charCodeAt(0) - 0x06f0))
      .replace(/[٠-٩]/g, ch => String(ch.charCodeAt(0) - 0x0660))
      .replace(/٫/g, '.');

    const rows = table.slice(1).map((cols, i) => {
      const values: Record<string, string> = {};
      headers.forEach((h, k) => {
        if (!RESERVED.has(h.toLowerCase())) values[h] = normDigits((cols[k] ?? '').trim());
      });
      const num = (key: string): number | undefined => {
        const idx = idxOf(key);
        if (idx < 0) return undefined;
        const v = parseInt(normDigits((cols[idx] ?? '').trim()), 10);
        return isNaN(v) ? undefined : v;
      };
      return {
        id: `row_${i}`,
        rep: num('rep') ?? 1,
        treatment: idxOf('treatment') >= 0 ? (cols[idxOf('treatment')] ?? '').trim() : `T${i + 1}`,
        sample: num('sample') ?? num('obs') ?? num('subsample'),
        row: num('row'),
        col: num('col'),
        factorA: num('factora'),
        factorB: num('factorb'),
        values,
      };
    });

    res.json({ success: true, data: { rows, headers } });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err?.message || 'خطا در خواندن CSV' });
  }
});

export default router;
