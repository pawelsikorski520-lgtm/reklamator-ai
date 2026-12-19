import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { getDb, getDocument, logEvent, nowIso } from '@/lib/db';
import { encryptText } from '@/lib/crypto';
import { isSameOrigin, jsonError, readJson, zodMessage } from '@/lib/http';
import { getDocumentBundle } from '@/lib/documents';

export const runtime = 'nodejs';

const patchSchema = z.object({
  contentText: z.string().trim().min(80, 'Treść dokumentu musi mieć co najmniej 80 znaków.').max(20000, 'Treść dokumentu jest zbyt długa.'),
});

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się, aby zobaczyć dokument.', 401);
  const { id } = await ctx.params;
  const bundle = await getDocumentBundle(id, user.id);
  if (!bundle) return jsonError('Nie znaleziono dokumentu.', 404);
  return NextResponse.json({
    ok: true,
    document: {
      id: bundle.doc.id,
      title: bundle.doc.title,
      documentType: bundle.doc.document_type,
      status: bundle.doc.status,
      contentText: bundle.content,
      aiMode: bundle.doc.ai_mode,
      legalBasisIds: bundle.legalBasisIds,
      pdfAllowed: Boolean(bundle.doc.pdf_allowed),
      docxAllowed: Boolean(bundle.doc.docx_allowed),
      revisionCount: bundle.doc.revision_count,
      maxRevisions: bundle.doc.max_revisions,
      createdAt: bundle.doc.created_at,
      updatedAt: bundle.doc.updated_at,
    },
    notes: bundle.notes,
    reminders: bundle.reminders,
    uploads: bundle.uploads,
    analysis: bundle.analysis,
    children: bundle.children,
  });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się, aby edytować dokument.', 401);
  const { id } = await ctx.params;
  const doc = await getDocument(id);
  if (!doc || doc.user_id !== user.id) return jsonError('Nie znaleziono dokumentu.', 404);
  const parsed = patchSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(zodMessage(parsed.error));
  const now = nowIso();
  const db = await getDb();
  await db.execute({ sql: 'UPDATE documents SET content_enc = ?, updated_at = ? WHERE id = ? AND user_id = ?', args: [encryptText(parsed.data.contentText), now, id, user.id] });
  await logEvent('document_edited', { type: doc.document_type }, user.id);
  return NextResponse.json({ ok: true, contentText: parsed.data.contentText, updatedAt: now, message: 'Zmiany zostały zapisane.' });
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się, aby usunąć dokument.', 401);
  const { id } = await ctx.params;
  const doc = await getDocument(id);
  if (!doc || doc.user_id !== user.id) return jsonError('Nie znaleziono dokumentu.', 404);
  const db = await getDb();
  await db.batch([
    { sql: 'DELETE FROM uploads WHERE document_id = ? AND user_id = ?', args: [id, user.id] },
    { sql: 'DELETE FROM documents WHERE id = ? AND user_id = ?', args: [id, user.id] },
  ], 'write');
  await logEvent('document_deleted', { type: doc.document_type }, user.id);
  return NextResponse.json({ ok: true, message: 'Dokument i przypisane do niego pliki zostały usunięte.' });
}
