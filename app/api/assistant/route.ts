import { NextResponse } from 'next/server';
import { assistantSchema } from '@/lib/schemas';
import { clientIp, isSameOrigin, jsonError, rateLimit, readJson, zodMessage } from '@/lib/http';
import { getCategory, logEvent } from '@/lib/db';
import { assistantAnswer } from '@/lib/generator';
import { getCurrentUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const limit = rateLimit(`assistant:${clientIp(req)}`, 20, 10 * 60 * 1000);
  if (!limit.ok) return jsonError('Zbyt wiele pytań w krótkim czasie. Odczekaj chwilę.', 429, { retryAfter: limit.retryAfter });
  const parsed = assistantSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(zodMessage(parsed.error));
  const category = parsed.data.categorySlug ? await getCategory(parsed.data.categorySlug) : null;
  const user = await getCurrentUser();
  const assistant = await assistantAnswer({
    message: parsed.data.message,
    category: category && category.active ? category : null,
    history: parsed.data.history,
  });
  await logEvent('assistant_query', { category: category?.slug ?? '', mode: assistant.mode }, user?.id);
  return NextResponse.json({ ok: true, assistant });
}
