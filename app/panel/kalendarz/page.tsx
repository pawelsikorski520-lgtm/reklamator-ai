import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import CalendarView, { type CalendarDoc, type CalendarReminder } from '@/components/panel/CalendarView';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Kalendarz i terminy' };

export default async function CalendarPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/logowanie?next=/panel/kalendarz');
  const db = await getDb();
  const docRowsResult = await db.execute({ sql: 'SELECT id, title, status, submitted_at, response_due_at FROM documents WHERE user_id = ? ORDER BY COALESCE(response_due_at, updated_at) ASC', args: [user.id] });
  const docRows = docRowsResult.rows as unknown as { id: string; title: string; status: string; submitted_at: string | null; response_due_at: string | null }[];
  const remRowsResult = await db.execute({
    sql: `SELECT r.id, r.document_id, r.title, r.note_enc, r.remind_at, r.done, d.title AS doc_title
       FROM reminders r LEFT JOIN documents d ON d.id = r.document_id AND d.user_id = r.user_id
       WHERE r.user_id = ? ORDER BY r.remind_at ASC`,
    args: [user.id],
  });
  const remRows = remRowsResult.rows as unknown as { id: string; document_id: string | null; title: string; note_enc: string | null; remind_at: string; done: number; doc_title: string | null }[];

  // Notatki przypomnień są zaszyfrowane — odszyfrowujemy tylko dla zalogowanego użytkownika.
  const { decryptText } = await import('@/lib/crypto');
  const docs: CalendarDoc[] = docRows.map((d) => ({ id: d.id, title: d.title, status: d.status, submittedAt: d.submitted_at, responseDueAt: d.response_due_at }));
  const reminders: CalendarReminder[] = remRows.map((r) => ({
    id: r.id,
    documentId: r.document_id,
    docTitle: r.doc_title,
    title: r.title,
    note: r.note_enc ? decryptText(r.note_enc) : '',
    remindAt: r.remind_at,
    done: Boolean(r.done),
  }));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Kalendarz i terminy</h1>
          <p>Historia spraw, daty złożenia, przewidywane terminy odpowiedzi i Twoje przypomnienia w jednym miejscu.</p>
        </div>
      </div>
      <CalendarView docs={docs} initialReminders={reminders} />
    </>
  );
}
