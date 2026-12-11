/**
 * analysisService.ts — ارتباط با backend (فقط اندپوینت‌های واقعی)
 * محاسبات آماری سمت مرورگر انجام می‌شود (localEngine.ts)؛ سرور فقط CSV و Excel را می‌داند.
 */
import type { DataRow, ExperimentalConfig, DesignType, AnalysisResult } from '../types';
import { API_BASE as BASE } from './apiBase';
/** ثبت شمارندهٔ تحلیل موفق روی سرور؛ خطا بر تجربهٔ کاربر تأثیری ندارد. */
export function recordAnalysis(): void {
  fetch(`${BASE}/stats/analysis`, { method: 'POST' }).catch(() => undefined);
}

export async function parseCSV(csv: string, traits: string[]): Promise<{ rows: DataRow[]; headers: string[] }> {
  const res = await fetch(`${BASE}/analysis/parse-csv`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ csv, traits }),
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'خطا در پردازش CSV');
  return json.data;
}

export function getSampleUrl(designType: DesignType): string {
  return `${BASE}/export/sample/${designType}`;
}

export async function exportToExcel(analysisResult: AnalysisResult, config: ExperimentalConfig, designTitle: string): Promise<void> {
  const res = await fetch(`${BASE}/export/excel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ analysisResult, config, designTitle }),
  });
  if (!res.ok) throw new Error('خطا در خروجی Excel');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'smartagri-results.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
