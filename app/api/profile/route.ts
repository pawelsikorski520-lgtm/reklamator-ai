import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb, nowIso } from '@/lib/db';
import { isSameOrigin, jsonError, readJson, zodMessage } from '@/lib/http';
import { profileSchema } from '@/lib/schemas';

export const runtime = 'nodejs';

export async function PATCH(req: Request) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się, aby edytować profil.', 401);
  const parsed = profileSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(zodMessage(parsed.error));
  const d = parsed.data;
  const db = await getDb();
  await db.execute({ sql: 'UPDATE users SET name = ?, address = ?, city = ?, postal_code = ?, updated_at = ? WHERE id = ?', args: [d.name, d.address, d.city, d.postalCode, nowIso(), user.id] });
  return NextResponse.json({ ok: true, message: 'Dane profilu zostały zapisane.' });
}
