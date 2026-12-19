import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, CalendarClock, CheckCircle2, Clock, FilePlus2, FileText, Sparkles, TriangleAlert } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { getCreditSummary, getDb } from '@/lib/db';
import { STATUS_LABELS } from '@/lib/constants';
import { formatDatePl, formatShortDate } from '@/lib/format';
import { getPlanNameForUser } from '@/lib/panel';

export const dynamic = 'force-dynamic';

export default async function PanelDashboard() {
  const user = await getCurrentUser();
  if (!user) redirect('/logowanie?next=/panel');
  const db = await getDb();
  const credits = await getCreditSummary(user.id);
  const docsResult = await db.execute({ sql: 'SELECT id, title, document_type, status, created_at, updated_at, response_due_at FROM documents WHERE user_id = ? ORDER BY updated_at DESC', args: [user.id] });
  const docs = docsResult.rows as unknown as { id: string; title: string; document_type: string; status: string; created_at: string; updated_at: string; response_due_at: string | null }[];
  const remindersResult = await db.execute({ sql: 'SELECT r.id, r.title, r.remind_at, r.document_id, r.done, d.title AS doc_title FROM reminders r LEFT JOIN documents d ON d.id = r.document_id WHERE r.user_id = ? AND r.done = 0 ORDER BY r.remind_at ASC LIMIT 6', args: [user.id] });
  const reminders = remindersResult.rows as unknown as { id: string; title: string; remind_at: string; document_id: string | null; done: number; doc_title: string | null }[];
  const active = docs.filter((d) => d.status !== 'closed');
  const dueSoon = docs
    .filter((d) => d.response_due_at && d.status !== 'closed')
    .sort((a, b) => String(a.response_due_at).localeCompare(String(b.response_due_at)))
    .slice(0, 4);
  const planName = await getPlanNameForUser(user.id);
  const recent = docs.slice(0, 5);
  const totalCredits = credits.complaint + credits.response + credits.appeal + credits.ocr;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Dzień dobry{user.name ? `, ${user.name.split(' ')[0]}` : ''}!</h1>
          <p>Zarządzaj swoimi pismami, terminami i pakietami w jednym miejscu.</p>
        </div>
        <Link href="/panel/kalendarz" className="btn btn-outline btn-sm"><CalendarClock size={16} /> Kalendarz</Link>
      </div>

      <div className="stat-grid">
        <div className="stat-card dark">
          <div className="top"><span className="lbl">Twój pakiet</span><span className="ico"><Sparkles size={17} /></span></div>
          <div className="val">{planName || 'Start'}</div>
          <div className="sub">{totalCredits > 0 ? `Dostępne środki: ${totalCredits}` : 'Brak aktywnych pakietów — analiza wstępna jest bezpłatna'}</div>
        </div>
        <div className="stat-card">
          <div className="top"><span className="lbl">Dokumenty</span><span className="ico"><FileText size={17} /></span></div>
          <div className="val">{docs.length}</div>
          <div className="sub">{active.length} aktywnych spraw</div>
        </div>
        <div className="stat-card">
          <div className="top"><span className="lbl">Do wygenerowania</span><span className="ico"><FilePlus2 size={17} /></span></div>
          <div className="val">{credits.complaint}</div>
          <div className="sub">dokumenty w pakiecie · odpowiedzi: {credits.response} · odwołania: {credits.appeal}</div>
        </div>
        <div className="stat-card">
          <div className="top"><span className="lbl">Przypomnienia</span><span className="ico"><CalendarClock size={17} /></span></div>
          <div className="val">{reminders.length}</div>
          <div className="sub">najbliższe: {reminders[0] ? formatShortDate(reminders[0].remind_at) : 'brak'}</div>
        </div>
      </div>

      {totalCredits === 0 && (
        <div className="alert alert-info mb-6">
          <Sparkles size={18} />
          <div className="flex-1">
            <b>Nie masz jeszcze pakietu?</b> Analiza wstępna w generatorze jest bezpłatna. Gotowe pismo z PDF kupisz od 14,99 zł jednorazowo — bez subskrypcji.
            <div className="mt-2"><Link href="/cennik" className="btn btn-primary btn-sm">Zobacz pakiety <ArrowRight size={14} /></Link></div>
          </div>
        </div>
      )}

      <div className="panel-grid-2">
        <section className="panel-card">
          <div className="panel-card-head">
            <h2>Ostatnie dokumenty</h2>
            {docs.length > 0 && <Link href="/panel/dokumenty" className="link text-xs">Zobacz wszystkie</Link>}
          </div>
          {recent.length === 0 ? (
            <div className="empty-state">
              <div className="ico"><FileText size={26} /></div>
              <h3>Jeszcze tu pusto</h3>
              <p>Opisz swoją sprawę w generatorze. Przygotujemy reklamację z Twoimi danymi i zweryfikowaną podstawą prawną. Analiza wstępna nic nie kosztuje.</p>
              <Link href="/generator" className="btn btn-primary">Stwórz pierwszą reklamację <ArrowRight size={16} /></Link>
            </div>
          ) : (
            <div className="doc-list">
              {recent.map((d) => (
                <Link key={d.id} href={`/panel/dokumenty/${d.id}`} className="doc-row">
                  <span className="doc-ico"><FileText size={18} /></span>
                  <div className="doc-main">
                    <span className="doc-title">{d.title}</span>
                    <div className="doc-meta">
                      <span className={`badge ${d.status === 'closed' ? 'badge-gray' : d.status === 'draft' ? 'badge-amber' : d.status === 'answered' ? 'badge-blue' : 'badge-green'}`}>{STATUS_LABELS[d.status] || d.status}</span>
                      <span>Aktualizacja: {formatShortDate(d.updated_at)}</span>
                      {d.response_due_at && <span>Termin: {formatShortDate(d.response_due_at)}</span>}
                    </div>
                  </div>
                  <span className="doc-side hide-sm"><ArrowRight size={16} /></span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <div className="side-stack">
          <section className="panel-card">
            <div className="panel-card-head"><h2>Środki w pakiecie</h2><Link href="/panel/platnosci" className="link text-xs">Płatności</Link></div>
            <div className="panel-card-body grid gap-2.5 text-sm">
              <div className="flex justify-between gap-3"><span style={{ color: 'var(--muted)' }}>Dokumenty (reklamacje)</span><b>{credits.complaint}</b></div>
              <div className="flex justify-between gap-3"><span style={{ color: 'var(--muted)' }}>Analizy odpowiedzi sprzedawcy</span><b>{credits.response}</b></div>
              <div className="flex justify-between gap-3"><span style={{ color: 'var(--muted)' }}>Odwołania / odpowiedzi</span><b>{credits.appeal}</b></div>
              <div className="flex justify-between gap-3"><span style={{ color: 'var(--muted)' }}>Analizy zdjęć (OCR)</span><b>{credits.ocr}</b></div>
              <div className="flex justify-between gap-3"><span style={{ color: 'var(--muted)' }}>Pobieranie PDF / DOCX</span><b>{credits.pdf ? 'PDF' : '—'}{credits.pdf && credits.docx ? ' + DOCX' : ''}</b></div>
            </div>
          </section>

          <section className="panel-card">
            <div className="panel-card-head"><h2>Terminy i przypomnienia</h2><Link href="/panel/kalendarz" className="link text-xs">Otwórz kalendarz</Link></div>
            <div className="panel-card-body">
              {dueSoon.length === 0 && reminders.length === 0 ? (
                <p className="text-sm m-0" style={{ color: 'var(--muted)', lineHeight: 1.65 }}>Brak nadchodzących terminów. Gdy oznaczysz pismo jako złożone, przypomnimy Ci o terminie odpowiedzi.</p>
              ) : (
                <div className="grid gap-0">
                  {dueSoon.map((d) => {
                    const overdue = d.response_due_at ? new Date(d.response_due_at).getTime() < Date.now() : false;
                    return (
                      <Link key={`due-${d.id}`} href={`/panel/dokumenty/${d.id}`} className="reminder-item">
                        {overdue ? <TriangleAlert size={17} className="mt-0.5 text-[color:var(--red)] shrink-0" /> : <Clock size={17} className="mt-0.5 text-[color:var(--amber)] shrink-0" />}
                        <div className="rmain">
                          <b>{d.title}</b>
                          <small>{overdue ? 'Termin minął: ' : 'Przewidywany termin odpowiedzi: '}{formatDatePl(d.response_due_at)}</small>
                        </div>
                      </Link>
                    );
                  })}
                  {reminders.slice(0, 3).map((r) => (
                    <div key={r.id} className="reminder-item">
                      <CheckCircle2 size={17} className="mt-0.5 text-[color:var(--green-dark)] shrink-0" />
                      <div className="rmain">
                        <b>{r.title}</b>
                        <small>{formatDatePl(r.remind_at, true)}{r.doc_title ? ` · ${r.doc_title}` : ''}</small>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="panel-card" style={{ background: 'var(--navy-950)', borderColor: 'var(--navy-800)', color: '#fff' }}>
            <div className="panel-card-body">
              <h2 className="text-lg font-bold mb-1.5" style={{ fontFamily: 'var(--font-display)' }}>Sprzedawca odpowiedział?</h2>
              <p className="text-sm mb-4" style={{ color: '#b3c4d4', lineHeight: 1.6 }}>Wklej jego odpowiedź w dokumencie. AI wyjaśni, co oznacza, czy odniesiono się do żądania, i przygotuje odwołanie.</p>
              <Link href="/panel/dokumenty" className="btn btn-primary btn-sm btn-block">Wybierz dokument <ArrowRight size={15} /></Link>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
