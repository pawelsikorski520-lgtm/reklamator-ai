import { NextResponse } from 'next/server';
import { assistantSchema } from '@/lib/schemas';
import { clientIp, isSameOrigin, jsonError, rateLimit, readJson, zodMessage } from '@/lib/http';
import { getCategory, getDb, logEvent } from '@/lib/db';
import { assistantAnswer } from '@/lib/generator';
import { getCurrentUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const maxDuration = 60;

export const ASSISTANT_DAILY_LIMIT = 200;

function startOfUtcDay(): string {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
}

async function hasAssistantPass(userId: string): Promise<boolean> {
  const db = await getDb();
  const res = await db.execute({
    sql: "SELECT 1 AS ok FROM entitlements WHERE user_id = ? AND plan_id = 'assistant' LIMIT 1",
    args: [userId],
  });
  return res.rows.length > 0;
}

async function assistantQuestionsToday(userId: string): Promise<number> {
  const db = await getDb();
  const res = await db.execute({
    sql: "SELECT COUNT(*) AS c FROM events WHERE user_id = ? AND type = 'assistant_query' AND created_at >= ?",
    args: [userId, startOfUtcDay()],
  });
  return Number(res.rows[0]?.c ?? 0);
}

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const user = await getCurrentUser();
  const hasPass = user ? await hasAssistantPass(user.id) : false;
  if (!hasPass) {
    const limit = rateLimit(`assistant:${clientIp(req)}`, 20, 10 * 60 * 1000);
    if (!limit.ok) return jsonError('Zbyt wiele pytań w krótkim czasie. Odczekaj chwilę.', 429, { retryAfter: limit.retryAfter });
  } else if (user) {
    const usedToday = await assistantQuestionsToday(user.id);
    if (usedToday >= ASSISTANT_DAILY_LIMIT) {
      return jsonError(
        `Wykorzystano dzienny limit ${ASSISTANT_DAILY_LIMIT} pytań w pakiecie Asystent. Limit odnowi się jutro.`,
        429,
        { code: 'ASSISTANT_DAILY_LIMIT' },
      );
    }
  }
  const parsed = assistantSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(zodMessage(parsed.error));
  const category = parsed.data.categorySlug ? await getCategory(parsed.data.categorySlug) : null;
  const assistant = await assistantAnswer({
    message: parsed.data.message,
    category: category && category.active ? category : null,
    history: parsed.data.history,
  });
  await logEvent('assistant_query', { category: category?.slug ?? '', mode: assistant.mode }, user?.id);
  return NextResponse.json({ ok: true, assistant });
}
