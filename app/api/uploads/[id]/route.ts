import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { isSameOrigin, jsonError } from '@/lib/http';

export const runtime = 'nodejs';

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się, aby usunąć plik.', 401);
  const { id } = await ctx.params;
  const db = await getDb();
  const result = await db.execute({ sql: 'DELETE FROM uploads WHERE id = ? AND user_id = ?', args: [id, user.id] });
  if (result.rowsAffected === 0) return jsonError('Nie znaleziono pliku.', 404);
  return NextResponse.json({ ok: true, message: 'Plik został trwale usunięty.' });
}
