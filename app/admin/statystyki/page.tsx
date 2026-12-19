import { getDb } from '@/lib/db';
import { formatPLN } from '@/lib/format';
import { STATUS_LABELS } from '@/lib/constants';

export const dynamic = 'force-dynamic';

const MONTH_SHORT = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];

function lastMonths(n: number): { key: string; label: string }[] {
  const out: { key: string; label: string }[] = [];
  const d = new Date();
  d.setDate(1);
  for (let i = n - 1; i >= 0; i -= 1) {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push({ key: `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`, label: `${MONTH_SHORT[m.getMonth()]} ${String(m.getFullYear()).slice(2)}` });
  }
  return out;
}

const EVENT_LABELS: Record<string, string> = {
  page_view: 'Odsłony strony',
  user_registered: 'Rejestracje',
  analysis_run: 'Analizy wstępne',
  assistant_message: 'Wiadomości asystenta',
  document_generated: 'Wygenerowane dokumenty',
  document_edited: 'Edycje dokumentów',
  document_revised: 'Korekty AI',
  document_downloaded: 'Pobrania plików',
  document_rated: 'Oceny dokumentów',
  response_analyzed: 'Analizy odpowiedzi',
  appeal_generated: 'Odwołania',
  response_draft_generated: 'Projekty odpowiedzi',
  checkout_started: 'Rozpoczęte płatności',
  purchase_paid: 'Opłacone zamówienia',
  reminder_created: 'Przypomnienia',
  ticket_created: 'Zgłoszenia',
  case_updated: 'Aktualizacje spraw',
  upload_ocr: 'Analizy zdjęć',
};

export default async function AdminStatsPage() {
  const db = await getDb();
  const months = lastMonths(6);
  const firstKey = months[0].key;

  const revRowsResult = await db.execute({ sql: "SELECT substr(created_at,1,7) AS m, SUM(amount_grosze) AS s, COUNT(*) AS c FROM purchases WHERE source IN ('stripe','transfer') AND status='paid' AND substr(created_at,1,7) >= ? GROUP BY m", args: [firstKey] });
  const revRows = revRowsResult.rows as unknown as { m: string; s: number; c: number }[];
  const docRowsResult = await db.execute({ sql: 'SELECT substr(created_at,1,7) AS m, COUNT(*) AS c FROM documents WHERE substr(created_at,1,7) >= ? GROUP BY m', args: [firstKey] });
  const docRows = docRowsResult.rows as unknown as { m: string; c: number }[];
  const userRowsResult = await db.execute({ sql: 'SELECT substr(created_at,1,7) AS m, COUNT(*) AS c FROM users WHERE substr(created_at,1,7) >= ? GROUP BY m', args: [firstKey] });
  const userRows = userRowsResult.rows as unknown as { m: string; c: number }[];
  const revMap = new Map(revRows.map((r) => [r.m, r]));
  const docMap = new Map(docRows.map((r) => [r.m, r.c]));
  const userMap = new Map(userRows.map((r) => [r.m, r.c]));
  const maxRev = Math.max(1, ...months.map((m) => revMap.get(m.key)?.s || 0));
  const maxDoc = Math.max(1, ...months.map((m) => docMap.get(m.key) || 0));

  const catRowsResult = await db.execute("SELECT COALESCE(c.name, d.category_slug) AS name, COUNT(*) AS c FROM documents d LEFT JOIN categories c ON c.slug = d.category_slug GROUP BY d.category_slug ORDER BY c DESC LIMIT 12");
  const catRows = catRowsResult.rows as unknown as { name: string; c: number }[];
  const maxCat = Math.max(1, ...catRows.map((c) => c.c));

  const statusRowsResult = await db.execute('SELECT status, COUNT(*) AS c FROM documents GROUP BY status');
  const statusRows = statusRowsResult.rows as unknown as { status: string; c: number }[];
  const typeRowsResult = await db.execute('SELECT document_type AS t, COUNT(*) AS c FROM documents GROUP BY document_type');
  const typeRows = typeRowsResult.rows as unknown as { t: string; c: number }[];
  const aiRowsResult = await db.execute('SELECT ai_mode AS m, COUNT(*) AS c FROM documents GROUP BY ai_mode');
  const aiRows = aiRowsResult.rows as unknown as { m: string; c: number }[];
  const totalDocs = statusRows.reduce((a, b) => a + b.c, 0) || 1;

  const eventRowsResult = await db.execute('SELECT type, COUNT(*) AS c FROM events GROUP BY type ORDER BY c DESC LIMIT 14');
  const eventRows = eventRowsResult.rows as unknown as { type: string; c: number }[];
  const ratingsResult = await db.execute('SELECT rating, COUNT(*) AS c FROM documents WHERE rating IS NOT NULL GROUP BY rating ORDER BY rating DESC');
  const ratings = ratingsResult.rows as unknown as { rating: number; c: number }[];
  const totalRated = ratings.reduce((a, b) => a + b.c, 0);
  const avgRatingResult = await db.execute('SELECT AVG(rating) AS v FROM documents WHERE rating IS NOT NULL');
  const avgRatingRow = avgRatingResult.rows[0] as unknown as { v: number | null };
  const totalUsersResult = await db.execute('SELECT COUNT(*) AS c FROM users');
  const totalUsers = (totalUsersResult.rows[0] as unknown as { c: number }).c;
  const payingUsersResult = await db.execute("SELECT COUNT(DISTINCT user_id) AS c FROM purchases WHERE source IN ('stripe','transfer') AND status='paid' AND user_id IS NOT NULL");
  const payingUsers = (payingUsersResult.rows[0] as unknown as { c: number }).c;
  const revenueResult = await db.execute("SELECT COALESCE(SUM(amount_grosze),0) AS s FROM purchases WHERE source IN ('stripe','transfer') AND status='paid'");
  const revenue = (revenueResult.rows[0] as unknown as { s: number }).s;
  const purchasesPaidResult = await db.execute("SELECT COUNT(*) AS c FROM purchases WHERE source IN ('stripe','transfer') AND status='paid'");
  const purchasesPaid = (purchasesPaidResult.rows[0] as unknown as { c: number }).c;
  const avgOrder = purchasesPaid > 0 ? Math.round(revenue / purchasesPaid) : 0;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Statystyki</h1>
          <p>Przychody, sprzedaż, dokumenty, kategorie i aktywność użytkowników. Przychód liczony jest wyłącznie z opłaconych płatności Stripe (bez pakietów nadanych ręcznie).</p>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card dark">
          <div className="top"><span className="lbl">Przychód łączny</span></div>
          <div className="val">{formatPLN(revenue).replace(',00', '')}</div>
          <div className="sub">{purchasesPaid} opłaconych zamówień</div>
        </div>
        <div className="stat-card">
          <div className="top"><span className="lbl">Średnia wartość zamówienia</span></div>
          <div className="val">{formatPLN(avgOrder).replace(',00', '')}</div>
          <div className="sub">średnia z opłaconych transakcji</div>
        </div>
        <div className="stat-card">
          <div className="top"><span className="lbl">Płacący użytkownicy</span></div>
          <div className="val">{payingUsers}</div>
          <div className="sub">z {totalUsers} zarejestrowanych ({totalUsers ? Math.round((payingUsers / totalUsers) * 100) : 0}%)</div>
        </div>
        <div className="stat-card">
          <div className="top"><span className="lbl">Średnia ocena pism</span></div>
          <div className="val">{avgRatingRow.v !== null ? `${avgRatingRow.v.toFixed(1)}/5` : '—'}</div>
          <div className="sub">{totalRated} ocenionych dokumentów</div>
        </div>
      </div>

      <div className="panel-grid-2 mb-6">
        <section className="panel-card">
          <div className="panel-card-head"><h2>Przychód z ostatnich 6 miesięcy</h2><span className="badge badge-green">Stripe, opłacone</span></div>
          <div className="panel-card-body">
            <div className="chart" role="img" aria-label="Wykres przychodu z ostatnich 6 miesięcy">
              {months.map((m) => {
                const r = revMap.get(m.key);
                const h = Math.max(3, Math.round(((r?.s || 0) / maxRev) * 150));
                return (
                  <div key={m.key} className="chart-col" title={`${m.label}: ${formatPLN(r?.s || 0)} (${r?.c || 0} zamówień)`}>
                    <div className="chart-bar" style={{ height: `${h}px` }} />
                    <small>{m.label}</small>
                  </div>
                );
              })}
            </div>
            <div className="admin-table-wrap mt-4">
              <table className="admin-table">
                <thead><tr><th>Miesiąc</th><th>Przychód</th><th>Zamówienia</th></tr></thead>
                <tbody>
                  {months.map((m) => <tr key={m.key}><td>{m.label}</td><td><b>{formatPLN(revMap.get(m.key)?.s || 0)}</b></td><td>{revMap.get(m.key)?.c || 0}</td></tr>)}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="panel-card">
          <div className="panel-card-head"><h2>Dokumenty i rejestracje w 6 miesiącach</h2></div>
          <div className="panel-card-body">
            <div className="chart" role="img" aria-label="Wykres dokumentów z ostatnich 6 miesięcy">
              {months.map((m) => {
                const c = docMap.get(m.key) || 0;
                const h = Math.max(3, Math.round((c / maxDoc) * 150));
                return (
                  <div key={m.key} className="chart-col" title={`${m.label}: ${c} dokumentów, ${userMap.get(m.key) || 0} rejestracji`}>
                    <div className="chart-bar" style={{ height: `${h}px`, opacity: 0.9 }} />
                    <small>{m.label}</small>
                  </div>
                );
              })}
            </div>
            <div className="admin-table-wrap mt-4">
              <table className="admin-table">
                <thead><tr><th>Miesiąc</th><th>Dokumenty</th><th>Nowi użytkownicy</th></tr></thead>
                <tbody>
                  {months.map((m) => <tr key={m.key}><td>{m.label}</td><td><b>{docMap.get(m.key) || 0}</b></td><td>{userMap.get(m.key) || 0}</td></tr>)}
                </tbody>
              </table>
            </div>
            <p className="text-xs mb-0 mt-3" style={{ color: 'var(--muted-2)' }}>Przychód nie jest przychodem księgowym — to suma opłaconych zamówień w aplikacji.</p>
          </div>
        </section>
      </div>

      <div className="panel-grid-2 mb-6">
        <section className="panel-card">
          <div className="panel-card-head"><h2>Dokumenty według kategorii</h2><span className="badge badge-gray">{totalDocs} łącznie</span></div>
          <div className="panel-card-body">
            {catRows.length === 0 ? <p className="text-sm m-0" style={{ color: 'var(--muted)' }}>Brak wygenerowanych dokumentów.</p> : catRows.map((c) => (
              <div key={c.name} className="bar-row">
                <span className="truncate" title={c.name}>{c.name}</span>
                <div className="bar-track"><div className="bar-fill" style={{ width: `${Math.round((c.c / maxCat) * 100)}%` }} /></div>
                <b className="text-right">{c.c}</b>
              </div>
            ))}
          </div>
        </section>

        <div className="grid gap-6">
          <section className="panel-card">
            <div className="panel-card-head"><h2>Statusy dokumentów</h2></div>
            <div className="panel-card-body grid gap-2">
              {statusRows.length === 0 ? <p className="text-sm m-0" style={{ color: 'var(--muted)' }}>Brak danych.</p> : statusRows.map((s) => (
                <div key={s.status} className="text-sm">
                  <div className="flex justify-between mb-1"><span>{STATUS_LABELS[s.status] || s.status}</span><b>{s.c} ({Math.round((s.c / totalDocs) * 100)}%)</b></div>
                  <div className="bar-track"><div className="bar-fill" style={{ width: `${Math.round((s.c / totalDocs) * 100)}%` }} /></div>
                </div>
              ))}
            </div>
          </section>

          <section className="panel-card">
            <div className="panel-card-head"><h2>Tryb generowania i typy pism</h2></div>
            <div className="panel-card-body grid gap-2 text-sm">
              {aiRows.map((a) => <div key={a.m} className="flex justify-between"><span>{a.m === 'ai' ? 'Model AI' : 'Tryb szablonowy'}</span><b>{a.c}</b></div>)}
              <div className="divider my-1" />
              {typeRows.length === 0 ? <span style={{ color: 'var(--muted)' }}>Brak pism.</span> : typeRows.map((t) => <div key={t.t} className="flex justify-between"><span>{t.t === 'complaint' ? 'Reklamacje' : t.t === 'appeal' ? 'Odwołania' : t.t === 'response' ? 'Odpowiedzi' : t.t}</span><b>{t.c}</b></div>)}
            </div>
          </section>

          <section className="panel-card">
            <div className="panel-card-head"><h2>Rozkład ocen dokumentów</h2></div>
            <div className="panel-card-body grid gap-2">
              {ratings.length === 0 ? <p className="text-sm m-0" style={{ color: 'var(--muted)' }}>Nikt jeszcze nie ocenił dokumentu.</p> : ratings.map((r) => (
                <div key={r.rating} className="bar-row" style={{ gridTemplateColumns: '54px minmax(0,1fr) 46px' }}>
                  <span>{'★'.repeat(r.rating)}</span>
                  <div className="bar-track"><div className="bar-fill" style={{ width: `${Math.round((r.c / totalRated) * 100)}%` }} /></div>
                  <b className="text-right">{r.c}</b>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <section className="panel-card">
        <div className="panel-card-head"><h2>Aktywność w aplikacji (zdarzenia)</h2><span className="badge badge-gray">łącznie</span></div>
        <div className="panel-card-body">
          {eventRows.length === 0 ? <p className="text-sm m-0" style={{ color: 'var(--muted)' }}>Brak zapisanych zdarzeń.</p> : (
            <div className="grid sm:grid-cols-2 gap-x-8">
              {eventRows.map((e) => (
                <div key={e.type} className="flex justify-between gap-3 py-2 text-sm" style={{ borderBottom: '1px solid var(--line)' }}>
                  <span>{EVENT_LABELS[e.type] || e.type}</span>
                  <b>{e.c}</b>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
