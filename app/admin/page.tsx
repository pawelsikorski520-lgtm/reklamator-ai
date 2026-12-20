import Link from 'next/link';
import { ArrowRight, Bot, CircleAlert, CreditCard, FileText, MessageSquareWarning, TrendingUp, Users } from 'lucide-react';
import { getDb, getConfigStatus } from '@/lib/db';
import { formatDatePl, formatPLN, formatShortDate } from '@/lib/format';
import { STATUS_LABELS, TICKET_STATUS_LABELS } from '@/lib/constants';
import Flash from '@/components/admin/Flash';

export const dynamic = 'force-dynamic';

export default async function AdminOverview({ searchParams }: { searchParams: Promise<{ msg?: string; blad?: string }> }) {
  const sp = await searchParams;
  const db = await getDb();
  const one = async <T,>(sql: string, ...params: unknown[]): Promise<T> => (await db.execute({ sql, args: params as any[] })).rows[0] as unknown as unknown as T;
  const all = async <T,>(sql: string, ...params: unknown[]): Promise<T[]> => (await db.execute({ sql, args: params as any[] })).rows as unknown as unknown as T[];

  const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const usersTotal = (await one<{ c: number }>('SELECT COUNT(*) AS c FROM users')).c;
  const usersNew = (await one<{ c: number }>('SELECT COUNT(*) AS c FROM users WHERE created_at >= ?', since30)).c;
  const docsTotal = (await one<{ c: number }>('SELECT COUNT(*) AS c FROM documents')).c;
  const docs30 = (await one<{ c: number }>('SELECT COUNT(*) AS c FROM documents WHERE created_at >= ?', since30)).c;
  const revenue = await one<{ sum: number; cnt: number }>("SELECT COALESCE(SUM(amount_grosze),0) AS sum, COUNT(*) AS cnt FROM purchases WHERE source IN ('stripe','transfer') AND status = 'paid'");
  const granted = (await one<{ c: number }>("SELECT COUNT(*) AS c FROM purchases WHERE status = 'granted'")).c;
  const pending = (await one<{ c: number }>("SELECT COUNT(*) AS c FROM purchases WHERE status = 'pending'")).c;
  const ticketsNew = (await one<{ c: number }>("SELECT COUNT(*) AS c FROM tickets WHERE status = 'new'")).c;
  const ticketsTotal = (await one<{ c: number }>('SELECT COUNT(*) AS c FROM tickets')).c;
  const aiDocs = (await one<{ c: number }>("SELECT COUNT(*) AS c FROM documents WHERE ai_mode = 'ai'")).c;
  const avgRating = (await one<{ v: number | null }>('SELECT AVG(rating) AS v FROM documents WHERE rating IS NOT NULL')).v;
  const ratedCount = (await one<{ c: number }>('SELECT COUNT(*) AS c FROM documents WHERE rating IS NOT NULL')).c;
  const config = getConfigStatus();

  const recentUsers = await all<{ id: string; name: string; email: string; role: string; created_at: string }>('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC LIMIT 6');
  const recentPurchases = await all<{ id: string; plan_id: string; amount_grosze: number; status: string; source: string; customer_email: string | null; created_at: string }>('SELECT id, plan_id, amount_grosze, status, source, customer_email, created_at FROM purchases ORDER BY created_at DESC LIMIT 6');
  const recentTickets = await all<{ id: string; name: string; email: string; type: string; subject: string; status: string; created_at: string }>('SELECT id, name, email, type, subject, status, created_at FROM tickets ORDER BY created_at DESC LIMIT 5');
  const recentDocs = await all<{ id: string; title: string; status: string; document_type: string; ai_mode: string; created_at: string; user_email: string }>('SELECT d.id, d.title, d.status, d.document_type, d.ai_mode, d.created_at, u.email AS user_email FROM documents d JOIN users u ON u.id = d.user_id ORDER BY d.created_at DESC LIMIT 6');

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Przegląd aplikacji</h1>
          <p>Najważniejsze liczby, sprzedaż, użytkownicy i zgłoszenia. Panel jest oddzielony od panelu użytkownika i wymaga roli administratora.</p>
        </div>
        <Link href="/admin/statystyki" className="btn btn-outline btn-sm"><TrendingUp size={16} /> Pełne statystyki</Link>
      </div>
      <Flash msg={sp.msg} blad={sp.blad} />

      <div className="stat-grid">
        <div className="stat-card dark">
          <div className="top"><span className="lbl">Przychód (Stripe)</span><span className="ico"><CreditCard size={17} /></span></div>
          <div className="val">{formatPLN(revenue.sum).replace(',00', '')}</div>
          <div className="sub">{revenue.cnt} opłaconych zamówień · {granted} nadanych ręcznie</div>
        </div>
        <div className="stat-card">
          <div className="top"><span className="lbl">Użytkownicy</span><span className="ico"><Users size={17} /></span></div>
          <div className="val">{usersTotal}</div>
          <div className="sub">+{usersNew} w ostatnich 30 dniach</div>
        </div>
        <div className="stat-card">
          <div className="top"><span className="lbl">Dokumenty</span><span className="ico"><FileText size={17} /></span></div>
          <div className="val">{docsTotal}</div>
          <div className="sub">+{docs30} w ostatnich 30 dniach · AI: {aiDocs}, szablon: {docsTotal - aiDocs}</div>
        </div>
        <div className="stat-card">
          <div className="top"><span className="lbl">Zgłoszenia</span><span className="ico"><MessageSquareWarning size={17} /></span></div>
          <div className="val">{ticketsNew}</div>
          <div className="sub">nowe z {ticketsTotal} wszystkich</div>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <div className="card card-pad !p-4 flex items-center gap-3">
          <span className="ico w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0" style={{ background: 'var(--mint)', color: 'var(--green-ink)' }}><CreditCard size={17} /></span>
          <div className="text-sm"><b>Płatności:</b> {config.stripe && config.stripeWebhook ? <span className="badge badge-green">Stripe + przelew</span> : <span className="badge badge-green">przelew i BLIK na telefon</span>}<div className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>Stripe: {config.stripe && config.stripeWebhook ? 'aktywny' : 'wyłączony (opcjonalny)'} · {pending} oczekujących wpłat</div></div>
        </div>
        <div className="card card-pad !p-4 flex items-center gap-3">
          <span className="ico w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0" style={{ background: 'var(--mint)', color: 'var(--green-ink)' }}><Bot size={17} /></span>
          <div className="text-sm"><b>Model AI:</b> {config.ai ? <span className="badge badge-green">aktywny</span> : <span className="badge badge-amber">tryb szablonowy</span>}<div className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>Model: {config.aiModel}</div></div>
        </div>
        <div className="card card-pad !p-4 flex items-center gap-3">
          <span className="ico w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0" style={{ background: 'var(--mint)', color: 'var(--green-ink)' }}><TrendingUp size={17} /></span>
          <div className="text-sm"><b>Ocena dokumentów:</b> {avgRating !== null ? `${avgRating.toFixed(1)}/5` : 'brak ocen'}<div className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>{ratedCount} ocenionych dokumentów</div></div>
        </div>
      </div>

      <div className="panel-grid-2 mb-6">
        <section className="panel-card">
          <div className="panel-card-head"><h2>Ostatnie dokumenty</h2><Link href="/admin/platnosci" className="link text-xs">Płatności</Link></div>
          {recentDocs.length === 0 ? <div className="panel-card-body text-sm" style={{ color: 'var(--muted)' }}>Brak dokumentów. Gdy użytkownicy zaczną generować pisma, pojawią się tutaj metadane (bez treści).</div> : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Dokument</th><th>Użytkownik</th><th>Status</th><th>Tryb</th><th>Data</th></tr></thead>
                <tbody>
                  {recentDocs.map((d) => (
                    <tr key={d.id}>
                      <td><b>{d.title}</b></td>
                      <td>{d.user_email}</td>
                      <td><span className="badge badge-gray">{STATUS_LABELS[d.status] || d.status}</span></td>
                      <td><span className={`badge ${d.ai_mode === 'ai' ? 'badge-green' : 'badge-amber'}`}>{d.ai_mode === 'ai' ? 'AI' : 'szablon'}</span></td>
                      <td>{formatShortDate(d.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="panel-card">
          <div className="panel-card-head"><h2>Ostatnie płatności</h2><Link href="/admin/platnosci" className="link text-xs">Wszystkie</Link></div>
          {recentPurchases.length === 0 ? <div className="panel-card-body text-sm" style={{ color: 'var(--muted)' }}>Brak transakcji. Płatności online wymagają kluczy Stripe.</div> : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Pakiet</th><th>Kwota</th><th>Status</th><th>Data</th></tr></thead>
                <tbody>
                  {recentPurchases.map((p) => (
                    <tr key={p.id}>
                      <td><b>{p.plan_id.toUpperCase()}</b><div className="text-xs" style={{ color: 'var(--muted)' }}>{p.customer_email || (p.source === 'admin' ? 'nadanie ręczne' : '—')}</div></td>
                      <td>{formatPLN(p.amount_grosze)}</td>
                      <td><span className={`badge ${p.status === 'paid' ? 'badge-green' : p.status === 'granted' ? 'badge-blue' : p.status === 'pending' ? 'badge-amber' : 'badge-red'}`}>{p.status === 'paid' ? 'opłacone' : p.status === 'granted' ? 'nadany' : p.status}</span></td>
                      <td>{formatShortDate(p.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <div className="panel-grid-2">
        <section className="panel-card">
          <div className="panel-card-head"><h2>Nowi użytkownicy</h2><Link href="/admin/uzytkownicy" className="link text-xs">Zarządzaj <ArrowRight size={12} className="inline" /></Link></div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Osoba</th><th>E-mail</th><th>Rola</th><th>Rejestracja</th></tr></thead>
              <tbody>
                {recentUsers.map((u) => (
                  <tr key={u.id}>
                    <td><b>{u.name || '—'}</b></td>
                    <td>{u.email}</td>
                    <td><span className={`badge ${u.role === 'admin' ? 'badge-navy' : 'badge-gray'}`}>{u.role}</span></td>
                    <td>{formatShortDate(u.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel-card">
          <div className="panel-card-head"><h2>Ostatnie zgłoszenia</h2><Link href="/admin/zgloszenia" className="link text-xs">Wszystkie</Link></div>
          {recentTickets.length === 0 ? <div className="panel-card-body text-sm" style={{ color: 'var(--muted)' }}>Brak zgłoszeń z formularza kontaktowego i zgłaszania błędów.</div> : (
            <div className="panel-card-body grid gap-3">
              {recentTickets.map((t) => (
                <div key={t.id} className="text-sm flex items-start gap-2 justify-between">
                  <div className="min-w-0">
                    <b className="block truncate">{t.subject}</b>
                    <span className="text-xs" style={{ color: 'var(--muted)' }}>{t.type === 'bug' ? 'Błąd' : 'Kontakt'} · {t.name} · {formatShortDate(t.created_at)}</span>
                  </div>
                  <span className={`badge ${t.status === 'new' ? 'badge-amber' : t.status === 'closed' ? 'badge-gray' : 'badge-blue'}`}>{TICKET_STATUS_LABELS[t.status] || t.status}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {(!config.stripe || !config.ai || !config.email) && (
        <div className="alert alert-info mt-6">
          <CircleAlert size={18} />
          <span>Brakuje części kluczy konfiguracyjnych. Sprawdź status w zakładce <Link href="/admin/konfiguracja" className="link">Konfiguracja</Link>. Obecnie: AI {config.ai ? 'aktywne' : 'wyłączone (tryb szablonowy)'}, Stripe {config.stripe && config.stripeWebhook ? 'aktywny' : 'nieskonfigurowany'}, e-mail {config.email ? 'aktywny' : 'nieskonfigurowany (reset hasła niedostępny)'}.</span>
        </div>
      )}
      <p className="text-xs mt-6" style={{ color: 'var(--muted-2)' }}>Ostatnie odświeżenie: {formatDatePl(new Date(), true)}</p>
    </>
  );
}
