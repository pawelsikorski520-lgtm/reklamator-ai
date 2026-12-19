import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getCreditSummary, getDb, logEvent, nowIso } from '@/lib/db';
import { encryptJson, encryptText } from '@/lib/crypto';
import { clientIp, isSameOrigin, jsonError, rateLimit, readJson, zodMessage } from '@/lib/http';
import { responseSchema } from '@/lib/schemas';
import { getDocumentBundle, takeCredit } from '@/lib/documents';
import { analyzeSellerReply } from '@/lib/generator';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się, aby przeanalizować odpowiedź.', 401);
  const limit = rateLimit(`response:${user.id}`, 12, 10 * 60 * 1000);
  if (!limit.ok) return jsonError('Zbyt wiele analiz w krótkim czasie. Odczekaj chwilę.', 429);
  const { id } = await ctx.params;
  const bundle = await getDocumentBundle(id, user.id);
  if (!bundle) return jsonError('Nie znaleziono dokumentu.', 404);
  if (!bundle.category) return jsonError('Nie znaleziono kategorii powiązanej z dokumentem.', 409);

  const credits = await getCreditSummary(user.id);
  if (credits.response <= 0) {
    return jsonError('Analiza odpowiedzi sprzedawcy jest dostępna w pakiecie PREMIUM i PRO. Wybierz pakiet, aby kontynuować.', 402, {
      code: 'UPGRADE_REQUIRED',
      requiredPlan: 'premium',
    });
  }

  const parsed = responseSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(zodMessage(parsed.error));

  const result = await analyzeSellerReply({
    originalTitle: bundle.doc.title,
    originalContent: bundle.content,
    originalBasisIds: bundle.legalBasisIds,
    category: bundle.category,
    replyText: parsed.data.replyText,
    replyImage: parsed.data.replyImage || undefined,
  });
  if (!result.ok) {
    return jsonError(result.error, result.notConfigured ? 503 : 502, result.notConfigured ? { code: 'AI_NOT_CONFIGURED' } : {});
  }

  const db = await getDb();
  let saved = false;
  const replyTextForDb = parsed.data.replyText || '[Odpowiedź sprzedawcy przekazana w formie zdjęcia]';
  const ent = await takeCredit(user.id, 'response');
  if (ent) {
    await db.execute({
      sql: `INSERT INTO response_analyses (id, user_id, document_id, reply_text_enc, analysis_enc, ai_mode, created_at) VALUES (?, ?, ?, ?, ?, 'ai', ?)`,
      args: [randomUUID(), user.id, id, encryptText(replyTextForDb), encryptJson(result.analysis), nowIso()],
    });
    if (['draft', 'submitted'].includes(bundle.doc.status)) {
      await db.execute({ sql: "UPDATE documents SET status = 'answered', updated_at = ? WHERE id = ? AND user_id = ?", args: [nowIso(), id, user.id] });
    }
    saved = true;
  }
  if (!saved) return jsonError('Brak dostępnej analizy odpowiedzi w Twoim pakiecie.', 402, { code: 'UPGRADE_REQUIRED' });
  const after = await getCreditSummary(user.id);
  await logEvent('response_analyzed', { appealPossible: result.analysis.appealPossible }, user.id);
  return NextResponse.json({
    ok: true,
    analysis: result.analysis,
    analysisId: bundle.analysis?.id,
    responseCreditsLeft: after.response,
    message: 'Analiza odpowiedzi jest gotowa.',
  });
}
