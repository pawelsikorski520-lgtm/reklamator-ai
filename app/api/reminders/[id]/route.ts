import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { isSameOrigin, jsonError, readJson } from '@/lib/http';

export const runtime = 'nodejs';

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się.', 401);
  const { id } = await ctx.params;
  const body = (await readJson(req)) as { done?: unknown } | null;
  if (typeof body?.done !== 'boolean') return jsonError('Nieprawidłowe dane.');
  const result = getDb().prepare('UPDATE reminders SET done = ? WHERE id = ? AND user_id = ?').run(body.done ? 1 : 0, id, user.id);
  if (result.changes === 0) return jsonError('Nie znaleziono przypomnienia.', 404);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się.', 401);
  const { id } = await ctx.params;
  const result = getDb().prepare('DELETE FROM reminders WHERE id = ? AND user_id = ?').run(id, user.id);
  if (result.changes === 0) return jsonError('Nie znaleziono przypomnienia.', 404);
  return NextResponse.json({ ok: true, message: 'Przypomnienie zostało usunięte.' });
}
