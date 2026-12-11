/**
 * routes/export.ts — export به Excel و ارائه نمونه
 */
import { Router, Request, Response } from 'express';
import ExcelJS from 'exceljs';

const router = Router();

/**
 * POST /api/export/excel
 * Body: { analysisResult, config, designTitle }
 * Returns: Excel file
 */
router.post('/excel', async (req: Request, res: Response) => {
  try {
    const { analysisResult, config, designTitle } = req.body;
    if (!analysisResult) { res.status(400).json({ success: false, error: 'داده‌ای ارسال نشده.' }); return; }

    const wb = new ExcelJS.Workbook();
    wb.creator = 'SmartAgri';
    wb.created = new Date();

    // ── Sheet 1: آمار توصیفی ──────────────────────────────
    const ws1 = wb.addWorksheet('آمار توصیفی');
    ws1.views = [{ rightToLeft: true }];
    ws1.columns = [
      { header: 'صفت', key: 'trait', width: 20 },
      { header: 'تعداد', key: 'n', width: 8 },
      { header: 'میانگین', key: 'mean', width: 14 },
      { header: 'انحراف معیار', key: 'sd', width: 14 },
      { header: 'واریانس', key: 'var', width: 14 },
      { header: 'CV%', key: 'cv', width: 10 },
      { header: 'حداقل', key: 'min', width: 12 },
      { header: 'حداکثر', key: 'max', width: 12 },
      { header: 'چولگی', key: 'skew', width: 10 },
      { header: 'W (Shapiro)', key: 'sw', width: 14 },
      { header: 'p-value (SW)', key: 'swp', width: 14 },
      { header: 'نرمال؟', key: 'norm', width: 10 },
    ];
    styleHeader(ws1);

    Object.values(analysisResult.traitStats || {}).forEach((s: any) => {
      ws1.addRow({
        trait: s.traitName, n: s.n,
        mean: round4(s.mean), sd: round4(s.stdDev), var: round4(s.variance),
        cv: round2(s.cv), min: round4(s.min), max: round4(s.max),
        skew: round4(s.skewness), sw: round4(s.swW), swp: round4(s.swPValue),
        norm: s.isNormal ? 'بله' : 'خیر',
      });
    });

    // آزمون همگنی واریانس بارتلت در انتهای شیت ۱
    const bartlettEntries = Object.values(analysisResult.bartlettResults || {}) as any[];
    if (bartlettEntries.length > 0) {
      ws1.addRow({});
      ws1.addRow({
        trait: 'آزمون بارتلت (همگنی واریانس)',
        n: 'df',
        mean: 'χ² محاسبه',
        sd: 'χ² جدول 5%',
        var: 'χ² جدول 1%',
        cv: 'p-value',
        min: 'S²p ادغام‌شده',
        max: 'نتیجه',
      });
      bartlettEntries.forEach((bt: any) => {
        ws1.addRow({
          trait: bt.traitName,
          n: bt.df,
          mean: round4(bt.chiSquare),
          sd: round4(bt.chiTab05),
          var: round4(bt.chiTab01),
          cv: round4(bt.pValue),
          min: round4(bt.pooledVariance),
          max: bt.isHomogeneous ? 'همگن (ns)' : `ناهمگن (${bt.significance})`,
        });
      });
    }

    // ── Sheet 2: ANOVA ────────────────────────────────────
    const ws2 = wb.addWorksheet('تجزیه واریانس (ANOVA)');
    ws2.views = [{ rightToLeft: true }];
    ws2.columns = [
      { header: 'صفت', key: 'trait', width: 20 },
      { header: 'منبع تغییرات', key: 'source', width: 28 },
      { header: 'df', key: 'df', width: 6 },
      { header: 'SS', key: 'ss', width: 14 },
      { header: 'MS', key: 'ms', width: 14 },
      { header: 'امید ریاضی (EMS)', key: 'ems', width: 20 },
      { header: 'F محاسبه', key: 'fc', width: 12 },
      { header: 'F جدول 5%', key: 'f05', width: 12 },
      { header: 'F جدول 1%', key: 'f01', width: 12 },
      { header: 'p-value', key: 'pv', width: 12 },
      { header: 'معنی‌داری', key: 'sig', width: 12 },
    ];
    styleHeader(ws2);

    Object.values(analysisResult.anovaResults || {}).forEach((a: any) => {
      a.sources.forEach((s: any) => {
        const isEff = s.fCalc > 0;
        ws2.addRow({
          trait: a.traitName, source: s.source, df: s.df,
          ss: round4(s.ss), ms: s.ms > 0 ? round4(s.ms) : '',
          ems: s.ems || '',
          fc: isEff ? round4(s.fCalc) : '',
          f05: s.fTab05 > 0 ? round4(s.fTab05) : '',
          f01: s.fTab01 > 0 ? round4(s.fTab01) : '',
          pv: isEff ? (s.pValue < 0.0001 ? '<0.0001' : round4(s.pValue)) : '',
          sig: isEff ? s.significance : '',
        });
      });
      const metaParts: string[] = [];
      if (a.cf != null) metaParts.push(`CF=${round4(a.cf)}`);
      if (a.grandMean != null) metaParts.push(`میانگین کل=${round4(a.grandMean)}`);
      if (a.cv != null) metaParts.push(`CV=${round2(a.cv)}%`);
      if (a.cvA != null && a.cvB != null) metaParts.push(`CV(a)=${round2(a.cvA)}% | CV(b)=${round2(a.cvB)}%`);
      if (a.relativeEfficiency != null) metaParts.push(`RE=${round2(a.relativeEfficiency)}%`);
      if (a.subsampling) metaParts.push(`چندمشاهده‌ای s=${a.subsampling.samplesPerUnit} | SS_EU=${round4(a.subsampling.ssEU)} | S_X̄=${round4(a.subsampling.seMean)} | S_d̄=${round4(a.subsampling.seDiff)}`);
      if (a.missingPlot) metaParts.push(`برآورد داده گمشده=${a.missingPlot.estimatedValue}`);
      if (metaParts.length) {
        ws2.addRow({ trait: a.traitName, source: metaParts.join('  |  ') });
      }
      ws2.addRow({});
    });

    // ── Sheet 3: مقایسه میانگین ───────────────────────────
    const ws3 = wb.addWorksheet('مقایسه میانگین');
    ws3.views = [{ rightToLeft: true }];
    ws3.columns = [
      { header: 'صفت', key: 'trait', width: 20 },
      { header: 'روش آزمون', key: 'method', width: 14 },
      { header: 'تیمار', key: 'name', width: 20 },
      { header: 'میانگین', key: 'mean', width: 14 },
      { header: 'گروه‌بندی / وضعیت', key: 'letter', width: 16 },
      { header: 'مقدار بحرانی / اختلاف با شاهد', key: 'crit', width: 24 },
    ];
    styleHeader(ws3);

    Object.values(analysisResult.postHocResults || {}).forEach((ph: any) => {
      ph.groups.forEach((g: any) => {
        ws3.addRow({
          trait: ph.traitName,
          method: ph.method,
          name: g.name,
          mean: round4(g.mean),
          letter: ph.method === 'DUNNETT' ? g.letter : g.letter.toUpperCase(),
          crit: ph.method === 'DUNNETT'
            ? (g.diffWithControl != null ? round4(g.diffWithControl) : '')
            : (ph.criticalValue != null ? round4(ph.criticalValue) : ''),
        });
      });
      ws3.addRow({});
    });

    // ── Sheet 4: برش اثر متقابل و خطاهای استاندارد کرت خردشده ──
    const hasSlices = analysisResult.interactionSlices && Object.keys(analysisResult.interactionSlices).length > 0;
    const hasSpSE = Object.values(analysisResult.anovaResults || {}).some((a: any) => a.splitPlotSE?.length);
    if (hasSlices || hasSpSE) {
      const wsExtra = wb.addWorksheet('اثرات ساده و خطاهای استاندارد');
      wsExtra.views = [{ rightToLeft: true }];
      wsExtra.columns = [
        { header: 'صفت', key: 'trait', width: 18 },
        { header: 'شرح / سطح برش', key: 'label', width: 38 },
        { header: 'df / فرمول', key: 'df', width: 24 },
        { header: 'SS / S_d̄', key: 'v1', width: 14 },
        { header: 'MS / LSD 5%', key: 'v2', width: 14 },
        { header: 'F محاسبه', key: 'fc', width: 12 },
        { header: 'p-value', key: 'pv', width: 12 },
        { header: 'معنی‌داری', key: 'sig', width: 10 },
      ];
      styleHeader(wsExtra);
      if (hasSlices) {
        Object.entries(analysisResult.interactionSlices).forEach(([trait, slices]: [string, any]) => {
          (slices || []).forEach((sl: any) => {
            wsExtra.addRow({
              trait, label: sl.factorLevel, df: sl.df,
              v1: round4(sl.ss), v2: round4(sl.ms), fc: round4(sl.fCalc),
              pv: sl.pValue < 0.0001 ? '<0.0001' : round4(sl.pValue), sig: sl.significance,
            });
          });
        });
      }
      if (hasSpSE) {
        wsExtra.addRow({});
        Object.values(analysisResult.anovaResults || {}).forEach((a: any) => {
          (a.splitPlotSE || []).forEach((se: any) => {
            wsExtra.addRow({
              trait: a.traitName, label: se.label, df: `${se.formula} (${se.dfLabel})`,
              v1: round4(se.seDiff), v2: round4(se.lsd05),
            });
          });
        });
      }
    }

    // ── Sheet 5: همبستگی و رگرسیون ────────────────────────
    if (analysisResult.correlationMatrix) {
      const ws4 = wb.addWorksheet('همبستگی و رگرسیون');
      ws4.views = [{ rightToLeft: true }];
      const traits = analysisResult.correlationMatrix.traits as string[];
      ws4.addRow(['ماتریس همبستگی پیرسون', ...traits]);
      traits.forEach((t1: string) => {
        const row: (string | number)[] = [t1];
        traits.forEach((t2: string) => {
          const cell = analysisResult.correlationMatrix.matrix[t1]?.[t2];
          row.push(cell ? `${round4(cell.r)} ${cell.significance}` : '-');
        });
        ws4.addRow(row);
      });
      if (analysisResult.regressionResults?.length) {
        ws4.addRow([]);
        ws4.addRow(['مدل رگرسیون خطی', 'معادله', 'R²', 'شیب', 'عرض از مبدأ']);
        analysisResult.regressionResults.forEach((rg: any) => {
          ws4.addRow([`${rg.independentTrait} → ${rg.dependentTrait}`, rg.equation, round4(rg.rSquare), round4(rg.slope), round4(rg.intercept)]);
        });
      }
      if (analysisResult.polynomialResponses?.length) {
        ws4.addRow([]);
        ws4.addRow(['منحنی پاسخ درجه دوم', 'معادله', 'R²', 'نقطه بهینه X*', 'مقدار بهینه Y*']);
        analysisResult.polynomialResponses.forEach((p: any) => {
          ws4.addRow([`${p.independentTrait} → ${p.dependentTrait}`, p.equation, round4(p.rSquare), p.optimalX ?? '-', p.optimalY ?? '-']);
        });
      }
    }

    // ── Sheet 6: خروجی SAS 9.4 (.lst) ──────────────────────
    if (analysisResult.softwareCode?.sasOutput) {
      const wsSas = wb.addWorksheet('خروجی SAS 9.4');
      wsSas.views = [{ rightToLeft: false }];
      wsSas.columns = [{ header: 'The SAS System — Listing Output (.lst)', key: 'line', width: 105 }];
      styleHeader(wsSas);
      String(analysisResult.softwareCode.sasOutput)
        .split(/\r?\n/)
        .forEach((line: string) => {
          const r = wsSas.addRow({ line });
          r.font = { name: 'Courier New', size: 10 };
        });
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="smartagri-results.xlsx"');
    await wb.xlsx.write(res);
  } catch (err: any) {
    console.error('Excel export error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/export/sas
 * Body: { format: 'lst' | 'html' | 'sas', content: string, filename?: string }
 * Returns: downloadable SAS 9.4 output (.lst / ODS .html / .sas program)
 */
router.post('/sas', (req: Request, res: Response) => {
  try {
    const { format, content, filename } = req.body || {};
    const fmt = String(format || 'lst').toLowerCase();
    if (!['lst', 'html', 'sas'].includes(fmt)) {
      res.status(400).json({ success: false, error: 'فرمت مجاز نیست (فقط lst، html یا sas).' });
      return;
    }
    if (typeof content !== 'string' || !content.trim()) {
      res.status(400).json({ success: false, error: 'محتوای خروجی SAS خالی است.' });
      return;
    }
    const safeBase = String(filename || `smartagri-sas94-output`)
      .replace(/[^A-Za-z0-9_\-.]/g, '_')
      .replace(/\.+(lst|html|sas)$/i, '')
      .slice(0, 64) || 'smartagri-sas94-output';
    const contentType =
      fmt === 'html' ? 'text/html; charset=utf-8' : 'text/plain; charset=utf-8';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${safeBase}.${fmt}"`);
    res.send(content);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/export/sample/:designType
 * دانلود فایل نمونه Excel برای هر طرح
 */
router.get('/sample/:designType', async (req: Request, res: Response) => {
  const { designType } = req.params;
  try {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'SmartAgri Sample';
    const ws = wb.addWorksheet('Data');
    ws.views = [{ rightToLeft: false }];

    const samples: Record<string, { cols: string[]; rows: (string | number)[][] }> = {
      CRD: {
        cols: ['rep', 'treatment', 'Yield', 'PlantHeight'],
        rows: [
          [1,'T1',45.2,88],[1,'T2',38.7,75],[1,'T3',52.1,95],[1,'T4',41.3,82],
          [2,'T1',43.8,85],[2,'T2',40.1,78],[2,'T3',50.4,92],[2,'T4',39.8,80],
          [3,'T1',46.5,90],[3,'T2',37.9,73],[3,'T3',53.6,97],[3,'T4',42.0,84],
        ],
      },
      RCBD: {
        cols: ['rep', 'treatment', 'Yield', 'GrainWeight'],
        rows: [
          [1,'T1',32.4,28.5],[1,'T2',28.9,25.1],[1,'T3',35.8,31.2],[1,'T4',30.1,26.8],
          [2,'T1',33.1,29.0],[2,'T2',27.5,24.3],[2,'T3',36.4,32.0],[2,'T4',31.2,27.5],
          [3,'T1',31.8,28.1],[3,'T2',29.2,25.8],[3,'T3',34.9,30.5],[3,'T4',29.7,26.2],
        ],
      },
      LSD: {
        cols: ['row', 'col', 'treatment', 'Yield'],
        rows: [
          [1,1,'A',45],[1,2,'B',38],[1,3,'C',52],[1,4,'D',41],
          [2,1,'C',50],[2,2,'D',40],[2,3,'A',47],[2,4,'B',36],
          [3,1,'B',37],[3,2,'A',44],[3,3,'D',42],[3,4,'C',53],
          [4,1,'D',43],[4,2,'C',51],[4,3,'B',39],[4,4,'A',46],
        ],
      },
      FACTORIAL: {
        cols: ['rep', 'factorA', 'factorB', 'treatment', 'Yield', 'BioMass'],
        rows: [
          [1,1,1,'A1B1',42.3,185],[1,1,2,'A1B2',45.8,192],[1,2,1,'A2B1',38.9,175],[1,2,2,'A2B2',51.2,210],
          [2,1,1,'A1B1',43.7,188],[2,1,2,'A1B2',44.2,190],[2,2,1,'A2B1',40.1,178],[2,2,2,'A2B2',49.8,205],
          [3,1,1,'A1B1',41.5,183],[3,1,2,'A1B2',46.3,195],[3,2,1,'A2B1',39.4,172],[3,2,2,'A2B2',52.1,214],
        ],
      },
      SPLIT_PLOT: {
        cols: ['rep', 'factorA', 'factorB', 'treatment', 'Yield', 'Protein'],
        rows: [
          [1,1,1,'A1B1',55.2,12.3],[1,1,2,'A1B2',58.7,13.1],[1,1,3,'A1B3',52.4,11.8],
          [1,2,1,'A2B1',62.1,14.2],[1,2,2,'A2B2',65.8,15.0],[1,2,3,'A2B3',59.3,13.5],
          [2,1,1,'A1B1',54.8,12.1],[2,1,2,'A1B2',59.2,13.3],[2,1,3,'A1B3',53.1,11.9],
          [2,2,1,'A2B1',63.4,14.5],[2,2,2,'A2B2',64.2,14.8],[2,2,3,'A2B3',60.1,13.8],
          [3,1,1,'A1B1',56.1,12.5],[3,1,2,'A1B2',57.9,12.9],[3,1,3,'A1B3',51.8,11.6],
          [3,2,1,'A2B1',61.5,14.0],[3,2,2,'A2B2',66.3,15.2],[3,2,3,'A2B3',58.7,13.2],
        ],
      },
    };

    const sample = samples[designType.toUpperCase()] || samples['CRD'];
    ws.addRow(sample.cols);
    sample.rows.forEach(r => ws.addRow(r));

    // استایل header
    const headerRow = ws.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };

    // راهنما در sheet جداگانه
    const wsGuide = wb.addWorksheet('راهنما');
    wsGuide.views = [{ rightToLeft: true }];
    wsGuide.addRow(['راهنمای پر کردن جدول داده‌ها']);
    wsGuide.addRow(['']);
    wsGuide.addRow(['ستون‌های اجباری:']);
    wsGuide.addRow(['rep', 'شماره تکرار (عدد صحیح از 1)']);
    wsGuide.addRow(['treatment', 'نام یا کد تیمار']);
    wsGuide.addRow(['صفات', 'هر ستون یک صفت — نام ستون = نام صفت']);
    wsGuide.addRow(['']);
    wsGuide.addRow(['نکات مهم:']);
    wsGuide.addRow(['- اعداد اعشاری با نقطه (.) یا ممیز فارسی (٫) قابل پذیرش هستند']);
    wsGuide.addRow(['- در طرح‌های RCBD، مربع لاتین و کرت‌های خردشده، حداکثر ۱ سلول خالی (داده گمشده) به‌صورت خودکار با فرمول یتس/اندرسون برآورد می‌شود']);
    wsGuide.addRow(['- برای طرح LSD: ستون‌های row و col اضافه کنید']);
    wsGuide.addRow(['- برای طرح فاکتوریل و کرت‌های خردشده: ستون‌های factorA و factorB اضافه کنید']);
    wsGuide.addRow(['- برای تجزیه چندمشاهده‌ای (Subsampling): ستون اختیاری sample (شماره نمونه فرعی) اضافه کنید']);
    wsGuide.getRow(1).font = { bold: true, size: 14 };

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="sample-${designType}.xlsx"`);
    await wb.xlsx.write(res);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Helpers
function styleHeader(ws: ExcelJS.Worksheet) {
  const row = ws.getRow(1);
  row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
  row.alignment = { horizontal: 'center', vertical: 'middle' };
  row.height = 22;
}
function round4(n: number) { return isNaN(n) ? 0 : Math.round(n * 10000) / 10000; }
function round2(n: number) { return isNaN(n) ? 0 : Math.round(n * 100) / 100; }

export default router;
