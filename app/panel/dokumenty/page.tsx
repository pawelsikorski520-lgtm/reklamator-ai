import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Plus, Sparkles } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { getCreditSummary, getDb } from '@/lib/db';
import DocumentsBrowser, { type DocListRow } from '@/components/panel/DocumentsBrowser';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Moje dokumenty' };

export default async function DocumentsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/logowanie?next=/panel/dokumenty');
  const credits = await getCreditSummary(user.id);
  const db = await getDb();
  const rowsResult = await db.execute({
    sql: `SELECT d.id, d.title, d.document_type, d.status, d.updated_at, d.submitted_at, d.response_due_at, d.rating, COALESCE(c.name, '') AS category_name
       FROM documents d LEFT JOIN categories c ON c.slug = d.category_slug
       WHERE d.user_id = ? ORDER BY d.updated_at DESC`,
    args: [user.id],
  });
  const rows = rowsResult.rows as unknown as { id: string; title: string; document_type: string; status: string; updated_at: string; submitted_at: string | null; response_due_at: string | null; rating: number | null; category_name: string }[];
  const docs: DocListRow[] = rows.map((r) => ({
    id: r.id,
    title: r.title,
    documentType: r.document_type,
    status: r.status,
    categoryName: r.category_name,
    updatedAt: r.updated_at,
    submittedAt: r.submitted_at,
    responseDueAt: r.response_due_at,
    rating: r.rating,
  }));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Moje dokumenty</h1>
          <p>Wszystkie Twoje reklamacje, odwołania i odpowiedzi. Wyszukaj pismo, filtruj po statusie i przejdź do edycji.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {credits.complaint > 0 ? (
            <Link href="/generator" className="btn btn-primary btn-sm"><Plus size={16} /> Nowa reklamacja</Link>
          ) : (
            <Link href="/cennik?plan=standard" className="btn btn-primary btn-sm"><Sparkles size={16} /> Dokup dokument</Link>
          )}
        </div>
      </div>
      {credits.complaint > 0 && (
        <div className="alert alert-success mb-5">
          <Sparkles size={18} />
          <span>Masz <b>{credits.complaint}</b> {credits.complaint === 1 ? 'dokument' : 'dokumenty'} do wygenerowania w pakiecie. <Link href="/generator" className="link">Przejdź do generatora</Link>.</span>
        </div>
      )}
      <DocumentsBrowser docs={docs} canCreate={credits.complaint > 0} />
    </>
  );
}
