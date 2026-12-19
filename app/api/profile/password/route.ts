import { NextResponse } from 'next/server';
import { getCurrentUser, validatePassword } from '@/lib/auth';
import { getDb, getUserById, nowIso } from '@/lib/db';
import { scryptPassword, verifyPassword } from '@/lib/crypto';
import { isSameOrigin, jsonError, readJson, zodMessage } from '@/lib/http';
import { changePasswordSchema } from '@/lib/schemas';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const current = await getCurrentUser();
  if (!current) return jsonError('Zaloguj się, aby zmienić hasło.', 401);
  const parsed = changePasswordSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(zodMessage(parsed.error));
  const user = await getUserById(current.id);
  if (!user || !verifyPassword(parsed.data.currentPassword, user.password_hash)) {
    return jsonError('Dotychczasowe hasło jest nieprawidłowe.', 400);
  }
  const passwordError = validatePassword(parsed.data.newPassword);
  if (passwordError) return jsonError(passwordError, 400);
  const db = await getDb();
  await db.execute({ sql: 'UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?', args: [scryptPassword(parsed.data.newPassword), nowIso(), user.id] });
  return NextResponse.json({ ok: true, message: 'Hasło zostało zmienione.' });
}
