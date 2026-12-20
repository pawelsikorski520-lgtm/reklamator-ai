import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { complaintCreateSchema } from '@/lib/schemas';
import { clientIp, isSameOrigin, jsonError, rateLimit, readJson, zodMessage } from '@/lib/http';
import { getCategory, getCreditSummary, getDb, getPlan, logEvent, nowIso } from '@/lib/db';
import { encryptJson, encryptText } from '@/lib/crypto';
import { generateComplaintLetter } from '@/lib/generator';
import { takeCredit } from '@/lib/documents';
import { UPLOAD_KIND_LABELS } from '@/lib/constants';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się, aby wygenerować dokument.', 401, { code: 'LOGIN_REQUIRED' });
  const limit = rateLimit(`generate:${user.id}`, 12, 10 * 60 * 1000);
  if (!limit.ok) return jsonError('Zbyt wiele prób generowania dokumentu. Odczekaj chwilę.', 429);

  const parsed = complaintCreateSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(zodMessage(parsed.error));
  const category = await getCategory(parsed.data.categorySlug);
  if (!category || !category.active) return jsonError('Wybrana kategoria sprawy jest niedostępna.', 404);

  const creditsBefore = await getCreditSummary(user.id);
  if (creditsBefore.complaint <= 0) {
    return jsonError('Brak dostępnego dokumentu w Twoim pakiecie. Wybierz pakiet STANDARD, PREMIUM lub PRO, aby wygenerować i pobrać pismo.', 402, {
      code: 'UPGRADE_REQUIRED',
      requiredPlan: 'standard',
    });
  }

  const { uploadIds, ...fields } = parsed.data;
  const attachments: string[] = [];
  const dbForUploads = await getDb();
  for (const uploadId of uploadIds || []) {
    const uploadResult = await dbForUploads.execute({ sql: 'SELECT kind, original_name FROM uploads WHERE id = ? AND user_id = ?', args: [uploadId, user.id] });
    const uploadRow = uploadResult.rows[0] as unknown as { kind: string; original_name: string } | undefined;
    if (uploadRow) attachments.push(`${UPLOAD_KIND_LABELS[uploadRow.kind] || 'Dokument'}: ${uploadRow.original_name}`);
  }
  const generated = await generateComplaintLetter(fields, category, { attachments });
  if (!generated.ok) return jsonError(generated.error, 502);
  const letter = generated.letter;

  const db = await getDb();
  const id = randomUUID();
  const now = nowIso();
  let created = false;
  const ent = await takeCredit(user.id, 'complaint');
  if (ent) {
    const plan = await getPlan(ent.plan_id);
    await db.execute({
      sql: `INSERT INTO documents (id, user_id, category_slug, document_type, title, status, fields_enc, content_enc, legal_basis_json, ai_mode, ai_model, complaint_credit_id, pdf_allowed, docx_allowed, revision_count, max_revisions, created_at, updated_at)
       VALUES (?, ?, ?, 'complaint', ?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
      args: [
        id,
        user.id,
        category.slug,
        letter.title,
        encryptJson(fields),
        encryptText(letter.contentText),
        JSON.stringify(letter.legalBasisIds),
        letter.mode,
        letter.model,
        ent.id,
        ent.pdf_allowed ? 1 : 0,
        ent.docx_allowed ? 1 : 0,
        plan?.revisions_per_doc || 3,
        now,
        now,
      ],
    });
    for (const uploadId of uploadIds || []) {
      await db.execute({ sql: 'UPDATE uploads SET document_id = ? WHERE id = ? AND user_id = ? AND document_id IS NULL', args: [id, uploadId, user.id] });
    }
    created = true;
  }

  if (!created) {
    return jsonError('Brak dostępnego dokumentu w Twoim pakiecie. Odśwież stronę i sprawdź saldo.', 402, { code: 'UPGRADE_REQUIRED' });
  }
  await logEvent('document_generated', { category: category.slug, mode: letter.mode, type: 'complaint' }, user.id);
  return NextResponse.json({ ok: true, id, mode: letter.mode, message: 'Dokument został przygotowany.' }, { status: 201 });
}
