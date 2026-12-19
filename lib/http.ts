import { NextResponse } from 'next/server';

export function jsonError(message: string, status = 400, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status });
}

export function jsonOk<T extends Record<string, unknown>>(data: T = {} as T, status = 200) {
  return NextResponse.json({ ok: true, ...data }, { status });
}

export function clientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]!.trim();
  return req.headers.get('x-real-ip') || 'local';
}

export function isSameOrigin(req: Request): boolean {
  // Nowoczesne przeglądarki wysyłają Sec-Fetch-Site. Wartość "same-origin" oznacza
  // żądanie z tej samej strony (także za zaufanym proxy podglądu), a "cross-site"
  // blokujemy niezależnie od nagłówka Origin.
  const fetchSite = req.headers.get('sec-fetch-site');
  if (fetchSite === 'same-origin') return true;
  if (fetchSite === 'cross-site') return false;
  const origin = req.headers.get('origin');
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const candidates = [
      req.headers.get('x-forwarded-host'),
      req.headers.get('host'),
      process.env.APP_URL ? new URL(process.env.APP_URL).host : '',
    ]
      .filter((v): v is string => Boolean(v))
      .flatMap((v) => v.split(','))
      .map((v) => v.trim());
    return candidates.includes(originHost);
  } catch {
    return false;
  }
}

type Bucket = { count: number; resetAt: number };
type GlobalWithLimiter = typeof globalThis & { __reklamatorRate?: Map<string, Bucket> };

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const g = globalThis as GlobalWithLimiter;
  if (!g.__reklamatorRate) g.__reklamatorRate = new Map();
  const store = g.__reklamatorRate;
  const now = Date.now();
  if (store.size > 5000) {
    for (const [k, v] of store) if (v.resetAt < now) store.delete(k);
  }
  const existing = store.get(key);
  if (!existing || existing.resetAt < now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  if (existing.count >= limit) {
    return { ok: false, retryAfter: Math.ceil((existing.resetAt - now) / 1000) };
  }
  existing.count += 1;
  return { ok: true, retryAfter: 0 };
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

export function zodMessage(error: { issues?: { message?: string }[] }): string {
  return error.issues?.[0]?.message || 'Nieprawidłowe dane formularza.';
}
