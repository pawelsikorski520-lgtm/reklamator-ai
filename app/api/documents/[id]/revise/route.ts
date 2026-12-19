import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDocument, getDb, logEvent, nowIso } from '@/lib/db';
import { decryptText, encryptText } from '@/lib/crypto';
import { clientIp, isSameOrigin, jsonError, rateLimit, readJson, zodMessage } from '@/lib/http';
import { reviseSchema } from '@/lib/schemas';
import { reviseDocumentWithAi } from '@/lib/generator';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się, aby poprawić dokument.', 401);
  const limit = rateLimit(`revise:${user.id}`, 15, 10 * 60 * 1000);
  if (!limit.ok) return jsonError('Zbyt wiele korekt w krótkim czasie. Odczekaj chwilę.', 429);
  const { id } = await ctx.params;
  const doc = await getDocument(id);
  if (!doc || doc.user_id !== user.id) return jsonError('Nie znaleziono dokumentu.', 404);
  if (doc.max_revisions <= 0 || doc.revision_count >= doc.max_revisions) {
    return jsonError('Wykorzystano limit korekt AI dla tego dokumentu. Możesz nadal edytować treść ręcznie.', 409, { code: 'REVISION_LIMIT' });
  }
  const parsed = reviseSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(zodMessage(parsed.error));
  const content = decryptText(doc.content_enc);
  const result = await reviseDocumentWithAi({ content, instruction: parsed.data.instruction });
  if (!result.ok) return jsonError(`${result.error} Dokument nie został zmieniony, a liczba korekt pozostała bez zmian.`, result.notConfigured ? 422 : 502, result.notConfigured ? { code: 'AI_NOT_CONFIGURED' } : {});
  const now = nowIso();
  const nextCount = doc.revision_count + 1;
  const db = await getDb();
  await db.execute({ sql: "UPDATE documents SET content_enc = ?, revision_count = ?, ai_mode = 'ai', ai_model = ?, updated_at = ? WHERE id = ? AND user_id = ?", args: [encryptText(result.content), nextCount, result.model, now, id, user.id] });
  await logEvent('document_revised', { type: doc.document_type }, user.id);
  return NextResponse.json({
    ok: true,
    contentText: result.content,
    revisionCount: nextCount,
    revisionsLeft: Math.max(0, doc.max_revisions - nextCount),
    updatedAt: now,
    message: 'Przygotowaliśmy poprawioną wersję. Sprawdź zmiany i zapisz lub pobierz dokument.',
  });
}
