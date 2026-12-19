import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDocument, getDb, nowIso } from '@/lib/db';
import { encryptText } from '@/lib/crypto';
import { isSameOrigin, jsonError, readJson, zodMessage } from '@/lib/http';
import { noteSchema } from '@/lib/schemas';

export const runtime = 'nodejs';

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się, aby dodać notatkę.', 401);
  const { id } = await ctx.params;
  const doc = await getDocument(id);
  if (!doc || doc.user_id !== user.id) return jsonError('Nie znaleziono dokumentu.', 404);
  const parsed = noteSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(zodMessage(parsed.error));
  const noteId = randomUUID();
  const now = nowIso();
  const db = await getDb();
  await db.execute({ sql: 'INSERT INTO notes (id, user_id, document_id, content_enc, created_at) VALUES (?, ?, ?, ?, ?)', args: [noteId, user.id, id, encryptText(parsed.data.content), now] });
  return NextResponse.json({ ok: true, note: { id: noteId, content: parsed.data.content, createdAt: now }, message: 'Notatka została dodana.' }, { status: 201 });
}
