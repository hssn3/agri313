/**
 * authStore.ts — مرحلهٔ ۱: دسترسی آزاد بدون ورود، رمز یا کیف‌پول توکن.
 * توابع ورود/ثبت‌نام/شارژ باقی مانده‌اند تا سازگاری importها حفظ شود، اما هیچ درخواستی به سرور نمی‌فرستند.
 */

export interface StudentUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'student';
  isActive: boolean;
  tokensLimit: number;
  tokensUsed: number;
  tokensRemaining: number;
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

const OPEN_STATUS: AuthSystemStatus = {
  isAuthenticated: false,
  mode: 'open',
  trialTokens: 0,
  tokenCostAnalysis: 0,
  tokenCostExcel: 0,
  supportContact: '',
  user: null,
};

const DISABLED_MSG = 'ورود و سیستم توکن در این نسخه غیرفعال است.';

export function getStoredToken(): string {
  return '';
}

export function setStoredToken(_token: string): void {
  // no-op: احراز هویت کاربر در این نسخه غیرفعال است
}

export function getAuthHeaders(): Record<string, string> {
  return {};
}

export async function fetchAuthStatus(): Promise<AuthSystemStatus> {
  return OPEN_STATUS;
}

export async function registerUser(_params: {
  name: string;
  email: string;
  password: string;
  voucherCode?: string;
}): Promise<{ token: string; user: StudentUser }> {
  throw new Error(DISABLED_MSG);
}

export async function loginUser(_params: {
  email?: string;
  password?: string;
  tokenCode?: string;
  name?: string;
}): Promise<{ token: string; user: StudentUser }> {
  throw new Error(DISABLED_MSG);
}

export async function redeemTokenCode(_code: string): Promise<StudentUser> {
  throw new Error(DISABLED_MSG);
}

export async function consumeActionToken(
  _action: 'analysis' | 'excel'
): Promise<{ allowed: boolean; consumed: number; user: StudentUser | null; error?: string; status?: number }> {
  return { allowed: true, consumed: 0, user: null };
}

export function logoutUser(): void {
  // no-op
}