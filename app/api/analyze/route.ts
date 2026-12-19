import { NextResponse } from 'next/server';
import { complaintBaseSchema } from '@/lib/schemas';
import { clientIp, isSameOrigin, jsonError, rateLimit, readJson, zodMessage } from '@/lib/http';
import { getCategory, logEvent } from '@/lib/db';
import { analyzeSituation } from '@/lib/generator';
import { getCurrentUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const limit = rateLimit(`analyze:${clientIp(req)}`, 20, 10 * 60 * 1000);
  if (!limit.ok) return jsonError('Zbyt wiele analiz w krótkim czasie. Odczekaj chwilę.', 429, { retryAfter: limit.retryAfter });
  const parsed = complaintBaseSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(zodMessage(parsed.error));
  const category = await getCategory(parsed.data.categorySlug);
  if (!category || !category.active) return jsonError('Wybrana kategoria sprawy jest niedostępna.', 404);
  const user = await getCurrentUser();
  const analysis = await analyzeSituation(parsed.data, category);
  await logEvent('analysis_completed', { category: category.slug, mode: analysis.mode }, user?.id);
  return NextResponse.json({ ok: true, analysis });
}
