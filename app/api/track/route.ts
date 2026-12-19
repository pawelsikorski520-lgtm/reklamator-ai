import { NextResponse } from 'next/server';
import { clientIp, isSameOrigin, jsonError, rateLimit, readJson } from '@/lib/http';
import { getCurrentUser } from '@/lib/auth';
import { logEvent } from '@/lib/db';

export const runtime = 'nodejs';

const ALLOWED = new Set(['page_view', 'generator_open', 'pricing_view', 'sample_open']);

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const limit = rateLimit(`track:${clientIp(req)}`, 80, 60 * 1000);
  if (!limit.ok) return NextResponse.json({ ok: true });
  const body = (await readJson(req)) as { type?: unknown; path?: unknown } | null;
  const type = typeof body?.type === 'string' && ALLOWED.has(body.type) ? body.type : 'page_view';
  const path = typeof body?.path === 'string' ? body.path.slice(0, 180) : '/';
  const user = await getCurrentUser();
  await logEvent(type, { path }, user?.id);
  return NextResponse.json({ ok: true });
}
