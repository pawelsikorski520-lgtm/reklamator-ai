import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDocument, getDb, logEvent, nowIso } from '@/lib/db';
import { isSameOrigin, jsonError, readJson, zodMessage } from '@/lib/http';
import { ratingSchema } from '@/lib/schemas';

export const runtime = 'nodejs';

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się, aby ocenić dokument.', 401);
  const { id } = await ctx.params;
  const doc = await getDocument(id);
  if (!doc || doc.user_id !== user.id) return jsonError('Nie znaleziono dokumentu.', 404);
  const parsed = ratingSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(zodMessage(parsed.error));
  const now = nowIso();
  const db = await getDb();
  await db.execute({ sql: 'UPDATE documents SET rating = ?, rating_comment = ?, rated_at = ?, updated_at = ? WHERE id = ? AND user_id = ?', args: [parsed.data.rating, parsed.data.comment || null, now, now, id, user.id] });
  await logEvent('document_rated', { rating: parsed.data.rating, type: doc.document_type }, user.id);
  return NextResponse.json({ ok: true, message: 'Dziękujemy za ocenę dokumentu.' });
}
