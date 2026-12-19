import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getCategory, getDocument, getDb, logEvent, nowIso } from '@/lib/db';
import { isSameOrigin, jsonError, readJson, zodMessage } from '@/lib/http';
import { caseUpdateSchema } from '@/lib/schemas';
import { addCalendarDaysFromInput, parseDateInput } from '@/lib/format';

export const runtime = 'nodejs';

function toIsoNoon(value: string): string | null {
  const date = parseDateInput(value.slice(0, 10));
  return date ? date.toISOString() : null;
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się, aby zarządzać sprawą.', 401);
  const { id } = await ctx.params;
  const doc = await getDocument(id);
  if (!doc || doc.user_id !== user.id) return jsonError('Nie znaleziono dokumentu.', 404);
  const parsed = caseUpdateSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(zodMessage(parsed.error));
  const d = parsed.data;

  let submittedAt: string | null = doc.submitted_at;
  if (d.submittedAt !== undefined) {
    if (d.submittedAt === '') submittedAt = null;
    else {
      const iso = toIsoNoon(d.submittedAt);
      if (!iso) return jsonError('Podaj poprawną datę złożenia reklamacji.');
      submittedAt = iso;
    }
  }

  let status = d.status ?? doc.status;
  if (d.submittedAt && !d.status && doc.status === 'draft' && submittedAt) status = 'submitted';

  let responseDueAt: string | null = doc.response_due_at;
  let responseNote: string | null = doc.response_rule_note;
  let responseBasis: string | null = doc.response_rule_basis;

  if (d.applySuggestedDeadline) {
    const category = await getCategory(doc.category_slug);
    if (!category || !category.responseVerified || category.responseDays === null) {
      return jsonError(
        'Dla tej kategorii nie wyznaczamy automatycznie terminu odpowiedzi. Sprawdź umowę i aktualne przepisy, a następnie ustaw termin ręcznie.',
        400,
        { code: 'NO_AUTO_DEADLINE' },
      );
    }
    if (!submittedAt) return jsonError('Najpierw podaj datę złożenia reklamacji.');
    const due = addCalendarDaysFromInput(submittedAt.slice(0, 10), category.responseDays);
    if (!due) return jsonError('Nie udało się obliczyć terminu.');
    responseDueAt = due;
    responseNote = category.responseNote;
    responseBasis = category.responseBasis;
  } else if (d.responseDueAt !== undefined) {
    if (d.responseDueAt === '') {
      responseDueAt = null;
      responseNote = null;
      responseBasis = null;
    } else {
      const iso = toIsoNoon(d.responseDueAt);
      if (!iso) return jsonError('Podaj poprawną datę przewidywanego terminu odpowiedzi.');
      responseDueAt = iso;
      responseNote = 'Termin ustawiony ręcznie przez użytkownika.';
      responseBasis = 'wpis ręczny';
    }
  }

  const db = await getDb();
  await db.execute({
    sql: `UPDATE documents SET status = ?, submitted_at = ?, response_due_at = ?, response_rule_note = ?, response_rule_basis = ?, updated_at = ? WHERE id = ? AND user_id = ?`,
    args: [status, submittedAt, responseDueAt, responseNote, responseBasis, nowIso(), id, user.id],
  });
  await logEvent('case_updated', { status }, user.id);
  return NextResponse.json({
    ok: true,
    case: {
      status,
      submittedAt,
      responseDueAt,
      responseRuleNote: responseNote,
      responseRuleBasis: responseBasis,
    },
    message: 'Sprawa została zaktualizowana.',
  });
}
