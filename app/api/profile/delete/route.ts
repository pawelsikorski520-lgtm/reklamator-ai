import { NextResponse } from 'next/server';
import { destroySession, getCurrentUser } from '@/lib/auth';
import { deleteUserAccount, getUserById, logEvent } from '@/lib/db';
import { verifyPassword } from '@/lib/crypto';
import { isSameOrigin, jsonError, readJson, zodMessage } from '@/lib/http';
import { deleteAccountSchema } from '@/lib/schemas';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const current = await getCurrentUser();
  if (!current) return jsonError('Zaloguj się, aby usunąć konto.', 401);
  if (current.role === 'admin') {
    return jsonError('Konto administratora nie może zostać usunięte z panelu. Zmień najpierw rolę lub usuń konto po stronie serwera.', 400);
  }
  const parsed = deleteAccountSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(zodMessage(parsed.error));
  const user = await getUserById(current.id);
  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    return jsonError('Hasło jest nieprawidłowe. Konto nie zostało usunięte.', 400);
  }
  await deleteUserAccount(user.id);
  await logEvent('account_deleted');
  await destroySession();
  return NextResponse.json({ ok: true, message: 'Konto i powiązane dane zostały usunięte.' });
}
