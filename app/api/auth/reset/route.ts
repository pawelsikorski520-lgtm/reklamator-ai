import { NextResponse } from 'next/server';
import { resetSchema } from '@/lib/schemas';
import { clientIp, isSameOrigin, jsonError, rateLimit, readJson, zodMessage } from '@/lib/http';
import { resetPasswordWithToken } from '@/lib/auth';
import { logEvent } from '@/lib/db';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const limit = rateLimit(`reset:${clientIp(req)}`, 10, 15 * 60 * 1000);
  if (!limit.ok) return jsonError('Zbyt wiele prób. Spróbuj ponownie później.', 429);
  const parsed = resetSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(zodMessage(parsed.error));
  const result = await resetPasswordWithToken(parsed.data.token, parsed.data.password);
  if (!result.ok) return jsonError(result.error, 400);
  await logEvent('password_reset_completed');
  return NextResponse.json({ ok: true });
}
