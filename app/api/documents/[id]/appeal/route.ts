import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getCreditSummary, getDb, getPlan, logEvent, nowIso } from '@/lib/db';
import { encryptJson, encryptText } from '@/lib/crypto';
import { isSameOrigin, jsonError, readJson, zodMessage } from '@/lib/http';
import { appealSchema } from '@/lib/schemas';
import { getDocumentBundle, takeCredit } from '@/lib/documents';
import { generateFollowUpLetter } from '@/lib/generator';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się, aby przygotować odwołanie.', 401);
  const { id } = await ctx.params;
  const bundle = await getDocumentBundle(id, user.id);
  if (!bundle) return jsonError('Nie znaleziono dokumentu.', 404);
  if (!bundle.category) return jsonError('Nie znaleziono kategorii powiązanej z dokumentem.', 409);
  if (!bundle.analysis) {
    return jsonError('Najpierw przeanalizuj odpowiedź sprzedawcy. Dopiero na jej podstawie przygotujemy odwołanie lub odpowiedź.', 409, { code: 'ANALYSIS_REQUIRED' });
  }

  const credits = await getCreditSummary(user.id);
  if (credits.appeal <= 0) {
    return jsonError('Brak dostępnego odwołania w Twoim pakiecie. Odwołanie i projekt odpowiedzi są dostępne w pakietach PREMIUM i PRO.', 402, {
      code: 'UPGRADE_REQUIRED',
      requiredPlan: 'premium',
    });
  }

  const parsed = appealSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(zodMessage(parsed.error));

  const result = await generateFollowUpLetter({
    fields: bundle.fields,
    originalTitle: bundle.doc.title,
    originalContent: bundle.content,
    originalBasisIds: bundle.legalBasisIds,
    category: bundle.category,
    replyText: bundle.analysis.replyText,
    analysis: bundle.analysis.analysis,
    mode: parsed.data.mode,
    extraContext: parsed.data.extraContext,
  });
  if (!result.ok) {
    return jsonError(result.error, result.notConfigured ? 503 : 502, result.notConfigured ? { code: 'AI_NOT_CONFIGURED' } : {});
  }

  const db = await getDb();
  const newId = randomUUID();
  const now = nowIso();
  let created = false;
  const ent = await takeCredit(user.id, 'appeal');
  if (ent) {
    const plan = await getPlan(ent.plan_id);
    await db.execute({
      sql: `INSERT INTO documents (id, user_id, category_slug, document_type, title, status, fields_enc, content_enc, legal_basis_json, ai_mode, ai_model, complaint_credit_id, pdf_allowed, docx_allowed, revision_count, max_revisions, parent_document_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'draft', ?, ?, ?, 'ai', ?, NULL, ?, ?, 0, ?, ?, ?, ?)`,
      args: [
        newId,
        user.id,
        bundle.doc.category_slug,
        parsed.data.mode,
        result.title,
        bundle.doc.fields_enc,
        encryptText(result.contentText),
        JSON.stringify(result.basisIds),
        process.env.OPENAI_MODEL || null,
        ent.pdf_allowed ? 1 : 0,
        ent.docx_allowed ? 1 : 0,
        plan?.revisions_per_doc || 3,
        id,
        now,
        now,
      ],
    });
    if (bundle.doc.status !== 'closed') {
      await db.execute({ sql: "UPDATE documents SET status = 'appeal', updated_at = ? WHERE id = ? AND user_id = ?", args: [now, id, user.id] });
    }
    created = true;
  }
  if (!created) return jsonError('Brak dostępnego odwołania w Twoim pakiecie.', 402, { code: 'UPGRADE_REQUIRED' });

  await logEvent(parsed.data.mode === 'appeal' ? 'appeal_generated' : 'response_draft_generated', {}, user.id);
  const after = await getCreditSummary(user.id);
  return NextResponse.json(
    {
      ok: true,
      id: newId,
      type: parsed.data.mode,
      appealCreditsLeft: after.appeal,
      message: parsed.data.mode === 'appeal' ? 'Odwołanie zostało przygotowane.' : 'Projekt odpowiedzi został przygotowany.',
    },
    { status: 201 },
  );
}
