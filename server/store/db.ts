/**
 * server/store/db.ts — ذخیره‌سازی اتمی و ایمن کاربران، توکن‌ها و کدهای اشتراک (لایسنس)
 * بدون وابستگی به ماژول‌های بومی C++ (سازگار ۱۰۰٪ با CloudLinux و Node 22)
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'admin' | 'student';
  isActive: boolean;
  tokensLimit: number; // -1 = نامحدود
  tokensUsed: number;
  planName: string;
  expiresAt: string | null;
  createdAt: string;
  lastLoginAt: string | null;
}

export type PublicUser = Omit<UserRecord, 'passwordHash'> & {
  tokensRemaining: number; // -1 = نامحدود
};

export interface VoucherCode {
  code: string;
  label: string;
  tokens: number; // -1 = نامحدود
  maxUses: number;
  usedCount: number;
  usedBy: string[];
  isActive: boolean;
  expiresAt: string | null;
  createdAt: string;
}

export interface SystemSettings {
  accessMode: 'token' | 'open';
  trialTokens: number;
  tokenCostAnalysis: number;
  tokenCostExcel: number;
  supportContact: string;
  totalAnalysesRun: number;
}

interface StoreSchema {
  secret: string;
  settings: SystemSettings;
  users: UserRecord[];
  vouchers: VoucherCode[];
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
      accessMode: 'token',
      trialTokens: 3,
      tokenCostAnalysis: 1,
      tokenCostExcel: 1,
      supportContact: 'پشتیبانی و خرید بسته توکن دانشجویی — از طریق پنل مدیریت کد اشتراک دریافت کنید',
      totalAnalysesRun: 0,
    },
    users: [],
    vouchers: [],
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
    const def = defaultStore();
    return {
      secret: parsed.secret || def.secret,
      settings: { ...def.settings, ...(parsed.settings || {}) },
      users: Array.isArray(parsed.users) ? parsed.users : [],
      vouchers: Array.isArray(parsed.vouchers) ? parsed.vouchers : [],
    };
  } catch {
    const fallback = defaultStore();
    writeStore(fallback);
    return fallback;
  }
}

function writeStore(data: StoreSchema): void {
  const file = getStorePath();
  const tmpFile = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, file);
}

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(plain, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(plain: string, stored: string): boolean {
  const [salt, origHex] = String(stored || '').split(':');
  if (!salt || !origHex) return false;
  const derived = crypto.scryptSync(plain, salt, 32);
  const orig = Buffer.from(origHex, 'hex');
  if (derived.length !== orig.length) return false;
  return crypto.timingSafeEqual(derived, orig);
}

function getSigningSecret(store: StoreSchema): string {
  return (process.env.JWT_SECRET && process.env.JWT_SECRET.trim()) || store.secret;
}

export function signSessionToken(user: UserRecord): string {
  const store = readStore();
  const secret = getSigningSecret(store);
  const payload = {
    uid: user.id,
    email: user.email,
    role: user.role,
    exp: Date.now() + 30 * 24 * 60 * 60 * 1000, // ۳۰ روز اعتبار
  };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `agri2.${body}.${sig}`;
}

export function verifySessionToken(token: string): { uid: string; email: string; role: string } | null {
  if (!token || !token.startsWith('agri2.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, body, sig] = parts;
  const store = readStore();
  const secret = getSigningSecret(store);
  const expectedSig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload.uid || (payload.exp && Date.now() > payload.exp)) return null;
    return { uid: payload.uid, email: payload.email, role: payload.role };
  } catch {
    return null;
  }
}

export function toPublicUser(u: UserRecord): PublicUser {
  const { passwordHash: _ignored, ...rest } = u;
  const tokensRemaining = u.tokensLimit === -1 ? -1 : Math.max(0, u.tokensLimit - u.tokensUsed);
  return { ...rest, tokensRemaining };
}

export function getSettings(): SystemSettings {
  return readStore().settings;
}

export function updateSettings(patch: Partial<SystemSettings>): SystemSettings {
  const store = readStore();
  if (patch.accessMode === 'token' || patch.accessMode === 'open') {
    store.settings.accessMode = patch.accessMode;
  }
  if (typeof patch.trialTokens === 'number' && patch.trialTokens >= 0) {
    store.settings.trialTokens = Math.floor(patch.trialTokens);
  }
  if (typeof patch.tokenCostAnalysis === 'number' && patch.tokenCostAnalysis >= 0) {
    store.settings.tokenCostAnalysis = Math.floor(patch.tokenCostAnalysis);
  }
  if (typeof patch.tokenCostExcel === 'number' && patch.tokenCostExcel >= 0) {
    store.settings.tokenCostExcel = Math.floor(patch.tokenCostExcel);
  }
  if (typeof patch.supportContact === 'string') {
    store.settings.supportContact = patch.supportContact.trim().slice(0, 240);
  }
  writeStore(store);
  return store.settings;
}

export function listUsers(): PublicUser[] {
  return readStore().users.map(toPublicUser);
}

export function findUserById(id: string): UserRecord | null {
  return readStore().users.find(u => u.id === id) ?? null;
}

export function findUserByEmail(email: string): UserRecord | null {
  const norm = String(email || '').trim().toLowerCase();
  return readStore().users.find(u => u.email.toLowerCase() === norm) ?? null;
}

function applyVoucherToUser(store: StoreSchema, user: UserRecord, rawCode: string): VoucherCode {
  const code = String(rawCode || '').trim().toUpperCase();
  const voucher = store.vouchers.find(v => v.code.toUpperCase() === code);
  if (!voucher) {
    throw new Error('کد توکن واردشده معتبر نیست.');
  }
  if (!voucher.isActive) {
    throw new Error('این کد توکن غیرفعال شده است.');
  }
  if (voucher.expiresAt && new Date(voucher.expiresAt).getTime() < Date.now()) {
    throw new Error('مهلت اعتبار این کد توکن به پایان رسیده است.');
  }
  if (voucher.maxUses > 0 && voucher.usedCount >= voucher.maxUses) {
    throw new Error('ظرفیت استفاده از این کد توکن تکمیل شده است.');
  }
  if (voucher.usedBy.includes(user.email.toLowerCase())) {
    throw new Error('شما قبلاً از این کد توکن استفاده کرده‌اید.');
  }

  voucher.usedCount += 1;
  voucher.usedBy.push(user.email.toLowerCase());

  if (voucher.tokens === -1 || user.tokensLimit === -1) {
    user.tokensLimit = -1;
  } else {
    user.tokensLimit += voucher.tokens;
  }
  user.planName = voucher.label || `بسته ${voucher.tokens === -1 ? 'نامحدود' : voucher.tokens + ' توکن'}`;
  return voucher;
}

export function registerStudent(params: {
  name: string;
  email: string;
  password: string;
  voucherCode?: string;
}): { token: string; user: PublicUser } {
  const name = String(params.name || '').trim();
  const email = String(params.email || '').trim().toLowerCase();
  const password = String(params.password || '');

  if (!name || name.length < 2) throw new Error('لطفاً نام و نام خانوادگی معتبر وارد کنید.');
  if (!email || email.length < 3) throw new Error('لطفاً ایمیل یا شماره موبایل معتبر وارد کنید.');
  if (!password || password.length < 4) throw new Error('رمز عبور باید حداقل ۴ کاراکتر باشد.');

  const store = readStore();
  if (store.users.some(u => u.email.toLowerCase() === email)) {
    throw new Error('این ایمیل یا شماره موبایل قبلاً ثبت شده است. لطفاً وارد شوید.');
  }

  const now = new Date().toISOString();
  const user: UserRecord = {
    id: `usr_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    name,
    email,
    passwordHash: hashPassword(password),
    role: 'student',
    isActive: true,
    tokensLimit: store.settings.trialTokens,
    tokensUsed: 0,
    planName: store.settings.trialTokens > 0 ? `هدیه عضویت (${store.settings.trialTokens} توکن)` : 'پایه',
    expiresAt: null,
    createdAt: now,
    lastLoginAt: now,
  };

  if (params.voucherCode && params.voucherCode.trim()) {
    applyVoucherToUser(store, user, params.voucherCode);
  }

  store.users.unshift(user);
  writeStore(store);
  return { token: signSessionToken(user), user: toPublicUser(user) };
}

export function loginStudent(params: {
  email?: string;
  password?: string;
  tokenCode?: string;
  name?: string;
}): { token: string; user: PublicUser } {
  const store = readStore();
  const now = new Date().toISOString();

  // ورود مستقیم با کد اشتراک / توکن (AGRI-...)
  if (params.tokenCode && params.tokenCode.trim()) {
    const code = params.tokenCode.trim().toUpperCase();
    const voucher = store.vouchers.find(v => v.code.toUpperCase() === code);
    if (!voucher) throw new Error('کد اشتراک / توکن واردشده یافت نشد.');
    if (!voucher.isActive) throw new Error('این کد اشتراک غیرفعال شده است.');
    if (voucher.expiresAt && new Date(voucher.expiresAt).getTime() < Date.now()) {
      throw new Error('مهلت اعتبار این کد اشتراک به پایان رسیده است.');
    }

    // اگر این کد تک‌کاربره است و قبلاً به یک حساب متصل شده، همان حساب را باز کن
    const linkedEmail = voucher.usedBy[0];
    if (voucher.maxUses === 1 && linkedEmail) {
      const existing = store.users.find(u => u.email.toLowerCase() === linkedEmail);
      if (existing) {
        if (!existing.isActive) throw new Error('حساب کاربری شما توسط مدیر غیرفعال شده است.');
        existing.lastLoginAt = now;
        writeStore(store);
        return { token: signSessionToken(existing), user: toPublicUser(existing) };
      }
    }

    // ساخت حساب دانشجویی متصل به این کد توکن
    const syntheticEmail = `${code.toLowerCase().replace(/[^a-z0-9]/g, '')}@student.smartagri.ir`;
    let user = store.users.find(u => u.email === syntheticEmail);
    if (!user) {
      user = {
        id: `usr_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        name: (params.name && params.name.trim()) || `دانشجو (${code})`,
        email: syntheticEmail,
        passwordHash: hashPassword(crypto.randomBytes(12).toString('hex')),
        role: 'student',
        isActive: true,
        tokensLimit: 0,
        tokensUsed: 0,
        planName: voucher.label,
        expiresAt: voucher.expiresAt,
        createdAt: now,
        lastLoginAt: now,
      };
      applyVoucherToUser(store, user, code);
      store.users.unshift(user);
    } else {
      if (!user.isActive) throw new Error('این کد اشتراک غیرفعال شده است.');
      user.lastLoginAt = now;
    }
    writeStore(store);
    return { token: signSessionToken(user), user: toPublicUser(user) };
  }

  // ورود عادی با ایمیل/موبایل و رمز عبور
  const email = String(params.email || '').trim().toLowerCase();
  const password = String(params.password || '');
  if (!email || !password) {
    throw new Error('ایمیل/شماره موبایل و رمز عبور الزامی است.');
  }
  const user = store.users.find(u => u.email.toLowerCase() === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new Error('ایمیل یا رمز عبور نادرست است.');
  }
  if (!user.isActive) {
    throw new Error('حساب کاربری شما غیرفعال شده است. با پشتیبانی تماس بگیرید.');
  }
  user.lastLoginAt = now;
  writeStore(store);
  return { token: signSessionToken(user), user: toPublicUser(user) };
}

export function redeemVoucherForUser(userId: string, code: string): PublicUser {
  const store = readStore();
  const user = store.users.find(u => u.id === userId);
  if (!user) throw new Error('کاربر یافت نشد.');
  if (!user.isActive) throw new Error('حساب کاربری غیرفعال است.');
  applyVoucherToUser(store, user, code);
  writeStore(store);
  return toPublicUser(user);
}

export function consumeUserToken(params: {
  userId?: string;
  action: 'analysis' | 'excel';
}): { allowed: boolean; consumed: number; user?: PublicUser; error?: string; code?: number } {
  const store = readStore();
  const cost = params.action === 'excel'
    ? store.settings.tokenCostExcel
    : store.settings.tokenCostAnalysis;

  if (store.settings.accessMode === 'open') {
    if (params.action === 'analysis') {
      store.settings.totalAnalysesRun += 1;
      writeStore(store);
    }
    const u = params.userId ? store.users.find(x => x.id === params.userId) : undefined;
    return { allowed: true, consumed: 0, user: u ? toPublicUser(u) : undefined };
  }

  if (!params.userId) {
    return {
      allowed: false,
      consumed: 0,
      code: 401,
      error: 'برای تحلیل داده‌های شخصی و دریافت خروجی اکسل، ابتدا وارد حساب دانشجویی شوید یا کد توکن خود را فعال کنید.',
    };
  }

  const user = store.users.find(u => u.id === params.userId);
  if (!user) {
    return { allowed: false, consumed: 0, code: 401, error: 'نشست کاربری معتبر نیست. لطفاً دوباره وارد شوید.' };
  }
  if (!user.isActive) {
    return { allowed: false, consumed: 0, code: 403, error: 'حساب کاربری شما غیرفعال شده است.' };
  }
  if (user.expiresAt && new Date(user.expiresAt).getTime() < Date.now()) {
    return { allowed: false, consumed: 0, code: 403, error: 'مهلت اعتبار اشتراک شما به پایان رسیده است.' };
  }

  if (user.tokensLimit !== -1 && (user.tokensUsed + cost) > user.tokensLimit) {
    return {
      allowed: false,
      consumed: 0,
      code: 402,
      user: toPublicUser(user),
      error: `موجودی توکن شما کافی نیست (باقی‌مانده: ${Math.max(0, user.tokensLimit - user.tokensUsed)} توکن). لطفاً کد شارژ جدید وارد کنید.`,
    };
  }

  user.tokensUsed += cost;
  if (params.action === 'analysis') {
    store.settings.totalAnalysesRun += 1;
  }
  writeStore(store);
  return { allowed: true, consumed: cost, user: toPublicUser(user) };
}

// ── مدیریت کاربران و کدهای توکن توسط ادمین ────────────────────────────────

export function adminCreateUser(params: {
  name: string;
  email: string;
  password: string;
  tokensLimit?: number;
  planName?: string;
  role?: 'admin' | 'student';
}): PublicUser {
  const name = String(params.name || '').trim();
  const email = String(params.email || '').trim().toLowerCase();
  const password = String(params.password || '');
  if (!name || !email || !password) throw new Error('نام، ایمیل و رمز عبور الزامی است.');

  const store = readStore();
  if (store.users.some(u => u.email.toLowerCase() === email)) {
    throw new Error('کاربری با این ایمیل از قبل وجود دارد.');
  }

  const tokensLimit = typeof params.tokensLimit === 'number' ? Math.floor(params.tokensLimit) : 20;
  const user: UserRecord = {
    id: `usr_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    name,
    email,
    passwordHash: hashPassword(password),
    role: params.role === 'admin' ? 'admin' : 'student',
    isActive: true,
    tokensLimit,
    tokensUsed: 0,
    planName: params.planName?.trim() || (tokensLimit === -1 ? 'اشتراک نامحدود' : `بسته ${tokensLimit} توکن`),
    expiresAt: null,
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
  };
  store.users.unshift(user);
  writeStore(store);
  return toPublicUser(user);
}

export function adminUpdateUser(id: string, patch: {
  name?: string;
  tokensLimit?: number;
  tokensUsed?: number;
  isActive?: boolean;
  planName?: string;
  password?: string;
}): PublicUser {
  const store = readStore();
  const user = store.users.find(u => u.id === id);
  if (!user) throw new Error('کاربر مورد نظر یافت نشد.');

  if (typeof patch.name === 'string' && patch.name.trim()) user.name = patch.name.trim();
  if (typeof patch.tokensLimit === 'number') user.tokensLimit = Math.floor(patch.tokensLimit);
  if (typeof patch.tokensUsed === 'number') user.tokensUsed = Math.max(0, Math.floor(patch.tokensUsed));
  if (typeof patch.isActive === 'boolean') user.isActive = patch.isActive;
  if (typeof patch.planName === 'string' && patch.planName.trim()) user.planName = patch.planName.trim();
  if (typeof patch.password === 'string' && patch.password.trim().length >= 4) {
    user.passwordHash = hashPassword(patch.password.trim());
  }

  writeStore(store);
  return toPublicUser(user);
}

export function adminDeleteUser(id: string): boolean {
  const store = readStore();
  const prev = store.users.length;
  store.users = store.users.filter(u => u.id !== id);
  if (store.users.length === prev) return false;
  writeStore(store);
  return true;
}

export function listVouchers(): VoucherCode[] {
  return readStore().vouchers;
}

export function generateVouchers(params: {
  count?: number;
  tokens?: number;
  maxUses?: number;
  label?: string;
  prefix?: string;
  expiresInDays?: number;
}): VoucherCode[] {
  const count = Math.min(50, Math.max(1, Math.floor(params.count ?? 1)));
  const tokens = typeof params.tokens === 'number' ? Math.floor(params.tokens) : 20;
  const maxUses = Math.max(1, Math.floor(params.maxUses ?? 1));
  const prefix = (params.prefix || 'AGRI').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'AGRI';
  const label = (params.label || '').trim() || (tokens === -1 ? 'اشتراک پایان‌نامه نامحدود' : `بسته دانشجویی ${tokens} توکن`);
  const expiresAt = params.expiresInDays && params.expiresInDays > 0
    ? new Date(Date.now() + params.expiresInDays * 86400000).toISOString()
    : null;

  const store = readStore();
  const created: VoucherCode[] = [];
  const now = new Date().toISOString();

  for (let i = 0; i < count; i++) {
    let code = '';
    do {
      const part1 = crypto.randomBytes(2).toString('hex').toUpperCase();
      const part2 = crypto.randomBytes(2).toString('hex').toUpperCase();
      code = `${prefix}-${part1}-${part2}`;
    } while (store.vouchers.some(v => v.code === code));

    const v: VoucherCode = {
      code,
      label,
      tokens,
      maxUses,
      usedCount: 0,
      usedBy: [],
      isActive: true,
      expiresAt,
      createdAt: now,
    };
    store.vouchers.unshift(v);
    created.push(v);
  }

  writeStore(store);
  return created;
}

export function deleteVoucher(code: string): boolean {
  const store = readStore();
  const norm = String(code || '').trim().toUpperCase();
  const prev = store.vouchers.length;
  store.vouchers = store.vouchers.filter(v => v.code.toUpperCase() !== norm);
  if (store.vouchers.length === prev) return false;
  writeStore(store);
  return true;
}

export function getAdminStats() {
  const store = readStore();
  const totalUsers = store.users.length;
  const activeUsers = store.users.filter(u => u.isActive).length;
  const totalTokensIssued = store.users.reduce((s, u) => s + (u.tokensLimit > 0 ? u.tokensLimit : 0), 0);
  const totalTokensUsed = store.users.reduce((s, u) => s + u.tokensUsed, 0);
  const activeVouchers = store.vouchers.filter(v => v.isActive && (v.maxUses === 0 || v.usedCount < v.maxUses)).length;

  return {
    totalUsers,
    activeUsers,
    totalAnalyses: store.settings.totalAnalysesRun,
    totalTokensIssued,
    totalTokensUsed,
    activeVouchers,
    totalVouchers: store.vouchers.length,
    accessMode: store.settings.accessMode,
    trialTokens: store.settings.trialTokens,
    tokenCostAnalysis: store.settings.tokenCostAnalysis,
    tokenCostExcel: store.settings.tokenCostExcel,
    supportContact: store.settings.supportContact,
    systemVersion: '2.0.0',
    storage: 'JSON ACID Store (data/store.json)',
  };
}
