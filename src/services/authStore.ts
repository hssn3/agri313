/**
 * authStore.ts — مدیریت نشست دانشجو/کاربر، موجودی توکن و فعال‌سازی کد اشتراک
 */
import { API_BASE } from './apiBase';

export interface StudentUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'student';
  isActive: boolean;
  tokensLimit: number; // -1 = نامحدود
  tokensUsed: number;
  tokensRemaining: number; // -1 = نامحدود
  planName: string;
  expiresAt: string | null;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AuthSystemStatus {
  isAuthenticated: boolean;
  mode: 'token' | 'open';
  trialTokens: number;
  tokenCostAnalysis: number;
  tokenCostExcel: number;
  supportContact: string;
  user: StudentUser | null;
}

const TOKEN_STORAGE_KEY = 'smartagri_auth_token';

export function getStoredToken(): string {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token: string): void {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage error
  }
}

export function getAuthHeaders(): Record<string, string> {
  const token = getStoredToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchAuthStatus(): Promise<AuthSystemStatus> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${API_BASE}/auth/status`, {
      headers: { ...getAuthHeaders() },
      signal: controller.signal,
    });
    const json = await res.json();
    if (!json.success) {
      return {
        isAuthenticated: false,
        mode: 'open',
        trialTokens: 3,
        tokenCostAnalysis: 1,
        tokenCostExcel: 1,
        supportContact: '',
        user: null,
      };
    }
    return json.data as AuthSystemStatus;
  } finally {
    clearTimeout(timer);
  }
}

export async function registerUser(params: {
  name: string;
  email: string;
  password: string;
  voucherCode?: string;
}): Promise<{ token: string; user: StudentUser }> {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'خطا در ثبت‌نام');
  setStoredToken(json.data.token);
  return json.data;
}

export async function loginUser(params: {
  email?: string;
  password?: string;
  tokenCode?: string;
  name?: string;
}): Promise<{ token: string; user: StudentUser }> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'خطا در ورود');
  setStoredToken(json.data.token);
  return json.data;
}

export async function redeemTokenCode(code: string): Promise<StudentUser> {
  const res = await fetch(`${API_BASE}/auth/redeem`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({ code }),
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'کد توکن نامعتبر است');
  return json.data.user;
}

export async function consumeActionToken(
  action: 'analysis' | 'excel'
): Promise<{ allowed: boolean; consumed: number; user: StudentUser | null; error?: string; status?: number }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(`${API_BASE}/auth/consume`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({ action }),
      signal: controller.signal,
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      return {
        allowed: false,
        consumed: 0,
        user: json?.data?.user ?? null,
        error: json?.error || 'دسترسی مجاز نیست.',
        status: res.status,
      };
    }
    return {
      allowed: true,
      consumed: json?.data?.consumed ?? 0,
      user: json?.data?.user ?? null,
    };
  } catch {
    // در صورت عدم دسترسی یا کندی شبکه (حالت آفلاین مرورگر)، اجرای محلی مسدود نشود
    return { allowed: true, consumed: 0, user: null };
  } finally {
    clearTimeout(timer);
  }
}

export function logoutUser(): void {
  setStoredToken('');
  fetch(`${API_BASE}/auth/logout`, { method: 'POST' }).catch(() => {});
}
