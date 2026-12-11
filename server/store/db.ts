/**
 * server/store/db.ts — ذخیره‌سازی اتمی و ایمن تنظیمات عمومی سامانه
 * بدون وابستگی به ماژول‌های بومی C++ (سازگار ۱۰۰٪ با CloudLinux و Node 22)
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface SystemSettings {
  accessMode: 'open';
  supportContact: string;
  totalAnalysesRun: number;
}

interface StoreSchema {
  secret: string;
  settings: SystemSettings;
}

function getStorePath(): string {
  const baseDir = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : path.join(__dirname, '..', '..', 'data');
  if (!fs.existsSync(baseDir)) {
    fs.mkdirSync(baseDir, { recursive: true });
  }
  return path.join(baseDir, 'store.json');
}

function defaultStore(): StoreSchema {
  return {
    secret: crypto.randomBytes(32).toString('hex'),
    settings: {
      accessMode: 'open',
      supportContact: 'دسترسی آزاد و بدون محدودیت توکن/رمز فعال است',
      totalAnalysesRun: 0,
    },
  };
}

function normalizeStore(raw: Partial<StoreSchema> | null | undefined): StoreSchema {
  const def = defaultStore();
  return {
    secret: raw?.secret || def.secret,
    settings: {
      accessMode: 'open',
      supportContact: typeof raw?.settings?.supportContact === 'string'
        ? raw.settings.supportContact.trim().slice(0, 240)
        : def.settings.supportContact,
      totalAnalysesRun: Number.isFinite(raw?.settings?.totalAnalysesRun)
        ? Math.max(0, Math.floor(raw!.settings!.totalAnalysesRun))
        : def.settings.totalAnalysesRun,
    },
  };
}

function readStore(): StoreSchema {
  const file = getStorePath();
  if (!fs.existsSync(file)) {
    const initial = defaultStore();
    writeStore(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(file, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreSchema>;
    return normalizeStore(parsed);
  } catch (err) {
    try {
      fs.copyFileSync(file, `${file}.corrupt-${Date.now()}`);
    } catch {
      /* ignore */
    }
    console.error('[store] store.json خراب است و بازنویسی نشد:', err);
    throw new Error('STORE_CORRUPTED: فایل داده خراب است؛ برای جلوگیری از حذف داده‌ها بازنویسی نشد.');
  }
}

function writeStore(data: StoreSchema): void {
  const file = getStorePath();
  const tmpFile = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, file);
}

export function getSettings(): SystemSettings {
  return readStore().settings;
}

/** ثبت یک تحلیل موفق؛ بدون توکن و بدون اطلاعات کاربر. */
export function recordAnalysis(): number {
  const store = readStore();
  store.settings.totalAnalysesRun += 1;
  writeStore(store);
  return store.settings.totalAnalysesRun;
}

export function updateSettings(patch: Partial<SystemSettings>): SystemSettings {
  const store = readStore();
  store.settings.accessMode = 'open';
  if (typeof patch.supportContact === 'string') {
    store.settings.supportContact = patch.supportContact.trim().slice(0, 240);
  }
  writeStore(store);
  return store.settings;
}

export function getAdminStats() {
  const store = readStore();
  return {
    totalUsers: 0,
    activeUsers: 0,
    totalAnalyses: store.settings.totalAnalysesRun,
    totalTokensIssued: 0,
    totalTokensUsed: 0,
    activeVouchers: 0,
    totalVouchers: 0,
    accessMode: store.settings.accessMode,
    trialTokens: 0,
    tokenCostAnalysis: 0,
    tokenCostExcel: 0,
    supportContact: store.settings.supportContact,
    systemVersion: '2.0.0',
    storage: 'JSON ACID Store (data/store.json)',
  };
}