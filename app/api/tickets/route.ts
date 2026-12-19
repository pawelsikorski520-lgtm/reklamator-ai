import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { ticketSchema } from '@/lib/schemas';
import { clientIp, isSameOrigin, jsonError, rateLimit, readJson, zodMessage } from '@/lib/http';
import { getCurrentUser } from '@/lib/auth';
import { encryptText } from '@/lib/crypto';
import { getDb, logEvent, nowIso } from '@/lib/db';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const limit = rateLimit(`ticket:${clientIp(req)}`, 6, 15 * 60 * 1000);
  if (!limit.ok) return jsonError('Zbyt wiele zgłoszeń. Spróbuj ponownie później.', 429);
  const parsed = ticketSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(zodMessage(parsed.error));
  const d = parsed.data;
  const user = await getCurrentUser();
  const db = await getDb();
  await db.execute({
    sql: `INSERT INTO tickets (id, user_id, name, email, type, subject, message_enc, page_url, severity, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)`,
    args: [
      randomUUID(),
      user?.id ?? null,
      d.name,
      d.email.toLowerCase(),
      d.type,
      d.subject,
      encryptText(d.message),
      d.type === 'bug' ? d.pageUrl || null : null,
      d.type === 'bug' ? d.severity || 'normal' : null,
      nowIso(),
    ],
  });
  await logEvent('ticket_created', { type: d.type }, user?.id);
  return NextResponse.json({
    ok: true,
    message: 'Wiadomość została zapisana i trafi do administratora. Odpowiedź wyślemy na podany adres e-mail.',
  });
}
