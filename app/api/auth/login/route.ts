import { NextResponse } from 'next/server';
import { loginSchema } from '@/lib/schemas';
import { clientIp, isSameOrigin, jsonError, rateLimit, readJson, zodMessage } from '@/lib/http';
import { authenticateUser, createSession } from '@/lib/auth';
import { logEvent } from '@/lib/db';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const body = await readJson(req);
  const emailKey = typeof (body as { email?: unknown })?.email === 'string' ? String((body as { email: string }).email).toLowerCase().slice(0, 200) : '';
  const limit = rateLimit(`login:${clientIp(req)}:${emailKey}`, 10, 15 * 60 * 1000);
  if (!limit.ok) return jsonError('Zbyt wiele prób logowania. Odczekaj chwilę i spróbuj ponownie.', 429);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return jsonError(zodMessage(parsed.error));
  const user = await authenticateUser(parsed.data.email, parsed.data.password);
  if (!user) return jsonError('Nieprawidłowy e-mail lub hasło.', 401);
  await createSession(user.id);
  await logEvent('login', { role: user.role }, user.id);
  return NextResponse.json({ ok: true, redirect: user.role === 'admin' ? '/admin' : '/panel', role: user.role });
}
