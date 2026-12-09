const rawBase = String(((import.meta as any).env && (import.meta as any).env.BASE_URL) || '/').trim();
export const APP_BASE = rawBase === './' ? '' : rawBase.replace(/\/+$/, '');

export const API_BASE = `${APP_BASE}/api`;
export const BOOK_URL = `${APP_BASE}/book/index.html`;
