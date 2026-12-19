import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb, getDocument, logEvent, nowIso } from '@/lib/db';
import { encryptText } from '@/lib/crypto';
import { isSameOrigin, jsonError, readJson, zodMessage } from '@/lib/http';
import { reminderSchema } from '@/lib/schemas';

export const runtime = 'nodejs';

function parseRemindAt(value: string): string | null {
  const candidate = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T09:00:00` : value;
  const date = new Date(candidate);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się, aby dodać przypomnienie.', 401);
  const parsed = reminderSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(zodMessage(parsed.error));
  const d = parsed.data;
  const remindAt = parseRemindAt(d.remindAt);
  if (!remindAt) return jsonError('Podaj poprawną datę i godzinę przypomnienia.');
  let documentId: string | null = null;
  if (d.documentId) {
    const doc = await getDocument(d.documentId);
    if (!doc || doc.user_id !== user.id) return jsonError('Nie znaleziono powiązanej sprawy.', 404);
    documentId = doc.id;
  }
  const id = randomUUID();
  const now = nowIso();
  const db = await getDb();
  await db.execute({ sql: 'INSERT INTO reminders (id, user_id, document_id, title, note_enc, remind_at, done, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)', args: [id, user.id, documentId, d.title, d.note ? encryptText(d.note) : null, remindAt, now] });
  await logEvent('reminder_created', { documentId: documentId ?? '' }, user.id);
  return NextResponse.json(
    { ok: true, reminder: { id, title: d.title, note: d.note, remindAt, done: false, documentId, createdAt: now }, message: 'Przypomnienie zostało dodane.' },
    { status: 201 },
  );
}
