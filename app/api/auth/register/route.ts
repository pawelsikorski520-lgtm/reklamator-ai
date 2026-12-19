import { NextResponse } from 'next/server';
import { registerSchema } from '@/lib/schemas';
import { clientIp, isSameOrigin, jsonError, rateLimit, readJson, zodMessage } from '@/lib/http';
import { createSession, registerUser } from '@/lib/auth';
import { logEvent } from '@/lib/db';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const limit = rateLimit(`register:${clientIp(req)}`, 8, 15 * 60 * 1000);
  if (!limit.ok) return jsonError('Zbyt wiele prób rejestracji. Spróbuj ponownie później.', 429);
  const parsed = registerSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(zodMessage(parsed.error));
  const result = await registerUser(parsed.data);
  if (!result.ok) return jsonError(result.error, 409);
  await createSession(result.user.id);
  await logEvent('signup', { source: 'web' }, result.user.id);
  return NextResponse.json({ ok: true, redirect: '/panel' }, { status: 201 });
}
