const rawBase = String(((import.meta as any).env && (import.meta as any).env.BASE_URL) || '/').trim();
const cleanBase = rawBase === './' ? '' : rawBase.replace(/\/+$/, '');

export const API_BASE = `${cleanBase}/api`;
