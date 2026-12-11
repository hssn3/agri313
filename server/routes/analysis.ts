/**
 * routes/analysis.ts — اندپوینت‌های کمکی
 * محاسبات اصلی client-side انجام می‌شود (localEngine.ts)؛ این route فقط CSV را می‌خواند.
 */
import { Router, type Request, type Response } from 'express';

const router = Router();

const RESERVED = new Set(['rep', 'treatment', 'row', 'col', 'factora', 'factorb', 'sample', 'obs', 'subsample']);

/** تشخیص خودکار جداکننده (کاما، نقطه‌ویرگول یا Tab) از روی سطر سرستون، بیرون از گیومه */
export function detectDelimiter(text: string): string {
  const src = text.replace(/^\uFEFF/, '');
  const counts: Record<string, number> = { ',': 0, ';': 0, '\t': 0 };
  let inQuotes = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (ch === '"') { inQuotes = !inQuotes; continue; }
    if (!inQuotes && (ch === '\n' || ch === '\r')) break;
    if (!inQuotes && ch in counts) counts[ch]++;
  }
  let best = ',';
  for (const d of [';', '\t']) if (counts[d] > counts[best]) best = d;
  return best;
}

/**
 * پارس CSV مطابق RFC 4180: پشتیبانی از فیلدهای داخل گیومه، جداکننده داخل فیلد،
 * گیومهٔ دوتایی ("") و خط‌پایان‌های LF/CRLF.
 */
export function parseCsv(text: string, delimiter = ','): string[][] {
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
    if (ch === delimiter) { row.push(field); field = ''; continue; }
    if (ch === '\r') continue;
    if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; continue; }
    field += ch;
  }
  if (field.length > 0 || row.length > 0) { row.push(field); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim() !== ''));
}

class CsvError extends Error {}

/**
 * POST /api/analysis/parse-csv
 * Body: { csv: string }
 * Returns: { rows, headers, delimiter, warnings }
 */
router.post('/parse-csv', (req: Request, res: Response) => {
  try {
    const { csv } = req.body as { csv?: string };
    if (!csv || typeof csv !== 'string') {
      res.status(400).json({ success: false, error: 'دادهٔ CSV ارسال نشده.' });
      return;
    }
    const delimiter = detectDelimiter(csv);
    const table = parseCsv(csv, delimiter);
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

    // ستون تیمار اجباری است؛ ساختن تیمار جدا برای هر ردیف تحلیل را بی‌صدا غلط می‌کرد
    if (idxOf('treatment') < 0) {
      res.status(400).json({
        success: false,
        error: 'ستون «treatment» در فایل یافت نشد. لطفاً ستونی با نام treatment برای نام تیمارها اضافه کنید.',
      });
      return;
    }

    const warnings: string[] = [];
    const hasRep = idxOf('rep') >= 0;
    const repCounter = new Map<string, number>();

    const rows = table.slice(1).map((cols, i) => {
      const lineNo = i + 2;
      const values: Record<string, string> = {};
      headers.forEach((h, k) => {
        if (!RESERVED.has(h.toLowerCase())) values[h] = normDigits((cols[k] ?? '').trim());
      });
      // اعداد صحیح ساختاری (تکرار، سطر، ستون، سطوح عامل): مقدار اعشاری یا نامعتبر خطای صریح دارد، نه گرد شدن بی‌صدا
      const num = (key: string): number | undefined => {
        const idx = idxOf(key);
        if (idx < 0) return undefined;
        const raw = normDigits((cols[idx] ?? '').trim());
        if (raw === '') return undefined;
        if (!/^[+-]?\d+$/.test(raw)) {
          throw new CsvError(`سطر ${lineNo}، ستون «${headers[idx]}»: مقدار «${raw}» باید عدد صحیح باشد.`);
        }
        return parseInt(raw, 10);
      };
      const treatment = (cols[idxOf('treatment')] ?? '').trim();
      if (!treatment) throw new CsvError(`سطر ${lineNo}: نام تیمار خالی است.`);

      let rep = num('rep');
      if (rep === undefined) {
        // بدون ستون rep: شماره‌گذاری ترتیبی تکرار درون هر تیمار (رفتار درست برای CRD)
        const next = (repCounter.get(treatment) ?? 0) + 1;
        repCounter.set(treatment, next);
        rep = next;
      }
      return {
        id: `row_${i}`,
        rep,
        treatment,
        sample: num('sample') ?? num('obs') ?? num('subsample'),
        row: num('row'),
        col: num('col'),
        factorA: num('factora'),
        factorB: num('factorb'),
        values,
      };
    });

    if (!hasRep) {
      warnings.push('ستون «rep» وجود نداشت؛ تکرارها به ترتیب ردیف‌ها درون هر تیمار شماره‌گذاری شدند (مناسب طرح کاملاً تصادفی). برای طرح بلوکی حتماً ستون rep را وارد کنید.');
    }

    res.json({ success: true, data: { rows, headers, delimiter, warnings } });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err?.message || 'خطا در خواندن CSV' });
  }
});

export default router;