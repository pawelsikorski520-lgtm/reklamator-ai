import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { isSameOrigin, jsonError } from '@/lib/http';

export const runtime = 'nodejs';

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się.', 401);
  const { id } = await ctx.params;
  const result = getDb().prepare('DELETE FROM notes WHERE id = ? AND user_id = ?').run(id, user.id);
  if (result.changes === 0) return jsonError('Nie znaleziono notatki.', 404);
  return NextResponse.json({ ok: true, message: 'Notatka została usunięta.' });
}
