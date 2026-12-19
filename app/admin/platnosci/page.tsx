import { Check, X } from 'lucide-react';
import { getDb, getPlans } from '@/lib/db';
import { formatDatePl, formatPLN } from '@/lib/format';
import Flash from '@/components/admin/Flash';
import { adminCancelTransfer, adminConfirmTransfer, adminStartTestTransfer } from '@/app/admin/actions';

export const dynamic = 'force-dynamic';

const STATUS_STYLE: Record<string, string> = { paid: 'badge-green', granted: 'badge-blue', pending: 'badge-amber', failed: 'badge-red', cancelled: 'badge-gray' };
const STATUS_LABEL: Record<string, string> = { paid: 'Opłacone', granted: 'Nadane ręcznie', pending: 'Oczekuje', failed: 'Nieudana', cancelled: 'Anulowana' };

export default async function AdminPaymentsPage({ searchParams }: { searchParams: Promise<{ msg?: string; blad?: string }> }) {
  const sp = await searchParams;
  const db = await getDb();
  const plans = await getPlans(false);
  const planNames = new Map(plans.map((p) => [p.id, p.name]));
  const summaryResult = await db.execute("SELECT COALESCE(SUM(CASE WHEN status='paid' AND source IN ('stripe','transfer') THEN amount_grosze END),0) AS revenue, SUM(CASE WHEN status='paid' AND source IN ('stripe','transfer') THEN 1 ELSE 0 END) AS paid, SUM(CASE WHEN status='granted' THEN 1 ELSE 0 END) AS granted, SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) AS pending, SUM(CASE WHEN status IN ('failed','cancelled') THEN 1 ELSE 0 END) AS failed FROM purchases");
  const summary = summaryResult.rows[0] as unknown as { revenue: number; paid: number | null; granted: number | null; pending: number | null; failed: number | null };
  const byPlanResult = await db.execute("SELECT plan_id, COUNT(*) AS c, COALESCE(SUM(amount_grosze),0) AS s FROM purchases WHERE source IN ('stripe','transfer') AND status='paid' GROUP BY plan_id ORDER BY s DESC");
  const byPlan = byPlanResult.rows as unknown as { plan_id: string; c: number; s: number }[];
  const purchasesResult = await db.execute('SELECT p.id, p.plan_id, p.amount_grosze, p.status, p.source, p.customer_email, p.stripe_session_id, p.note, p.created_at, p.paid_at, u.email AS user_email FROM purchases p LEFT JOIN users u ON u.id = p.user_id ORDER BY p.created_at DESC LIMIT 300');
  const purchases = purchasesResult.rows as unknown as { id: string; plan_id: string; amount_grosze: number; status: string; source: string; customer_email: string | null; stripe_session_id: string | null; note: string | null; created_at: string; paid_at: string | null; user_email: string | null }[];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Płatności i przychody</h1>
          <p>Przychód to opłacone płatności Stripe oraz potwierdzone przelewy. Pakiety nadane ręcznie przez administratora mają kwotę 0 zł i nie są wliczane do sprzedaży. Płatności testowe też się nie liczą.</p>
        </div>
      </div>
      <Flash msg={sp.msg} blad={sp.blad} />

      <section className="panel-card mb-5">
        <div className="panel-card-head"><h2>Test przelewu za 1 zł</h2><span className="badge badge-amber">Nie liczy się do przychodu</span></div>
        <div className="panel-card-body">
          <p className="text-sm mt-0" style={{ color: 'var(--muted)', lineHeight: 1.65 }}>
            Utwórz testowe zamówienie na 1 zł, otwórz stronę z danymi do przelewu i potwierdź wpłatę w tabeli poniżej. Pakiet testowy nie jest liczony do przychodu.
          </p>
          <form action={adminStartTestTransfer}>
            <button type="submit" className="btn btn-primary btn-sm">Utwórz testowy przelew 1 zł</button>
          </form>
        </div>
      </section>

      <div className="stat-grid">
        <div className="stat-card dark"><div className="top"><span className="lbl">Przychód łączny</span></div><div className="val">{formatPLN(summary.revenue).replace(',00', '')}</div><div className="sub">{summary.paid || 0} opłaconych płatności (Stripe i przelewy)</div></div>
        <div className="stat-card"><div className="top"><span className="lbl">Średnia wartość</span></div><div className="val">{formatPLN((summary.paid || 0) > 0 ? Math.round(summary.revenue / (summary.paid || 1)) : 0).replace(',00', '')}</div><div className="sub">na opłacone zamówienie</div></div>
        <div className="stat-card"><div className="top"><span className="lbl">Oczekujące</span></div><div className="val">{summary.pending || 0}</div><div className="sub">sesje bez potwierdzenia płatności</div></div>
        <div className="stat-card"><div className="top"><span className="lbl">Nieudane / anulowane</span></div><div className="val">{summary.failed || 0}</div><div className="sub">środki nie zostały pobrane</div></div>
      </div>

      <div className="grid md:grid-cols-2 gap-5 mb-6">
        <section className="panel-card">
          <div className="panel-card-head"><h2>Sprzedaż według pakietów</h2><span className="badge badge-green">Stripe i przelewy</span></div>
          <div className="panel-card-body">
            {byPlan.length === 0 ? <p className="text-sm m-0" style={{ color: 'var(--muted)' }}>Brak opłaconych zamówień. Sprzedaż pojawi się po skonfigurowaniu Stripe i pierwszej płatności.</p> : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Pakiet</th><th>Liczba</th><th>Przychód</th></tr></thead>
                  <tbody>{byPlan.map((b) => <tr key={b.plan_id}><td><b>{planNames.get(b.plan_id) || b.plan_id}</b></td><td>{b.c}</td><td><b>{formatPLN(b.s)}</b></td></tr>)}</tbody>
                </table>
              </div>
            )}
          </div>
        </section>
        <section className="panel-card">
          <div className="panel-card-head"><h2>Pakiety nadane ręcznie</h2><span className="badge badge-blue">{summary.granted || 0}</span></div>
          <div className="panel-card-body">
            <p className="text-sm mt-0" style={{ color: 'var(--muted)', lineHeight: 1.7 }}>Administrator może nadać pakiet użytkownikowi w zakładce <b>Użytkownicy</b> — np. w ramach reklamacji usługi lub testów. Takie nadania mają źródło <code>admin</code>, status <code>granted</code> i kwotę 0 zł, więc nie zawyżają przychodu ani sprzedaży.</p>
            <p className="text-sm mb-0" style={{ color: 'var(--muted)', lineHeight: 1.7 }}>Webhook Stripe prowadzi pod adresem <code>/api/payments/webhook</code> i weryfikuje podpis. Status płatności jest dodatkowo potwierdzany bezpośrednio przez <code>stripe.checkout.sessions.retrieve</code>.</p>
          </div>
        </section>
      </div>

      <div className="panel-card">
        <div className="panel-card-head"><h2>Wszystkie transakcje</h2><span className="badge badge-gray">{purchases.length}</span></div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Data</th><th>Użytkownik</th><th>Pakiet</th><th>Kwota</th><th>Status</th><th>Źródło</th><th>Szczegóły</th></tr></thead>
            <tbody>
              {purchases.length === 0 && <tr><td colSpan={7} className="text-center py-6" style={{ color: 'var(--muted)' }}>Brak transakcji w bazie.</td></tr>}
              {purchases.map((p) => (
                <tr key={p.id}>
                  <td>{formatDatePl(p.created_at, true)}</td>
                  <td>{p.customer_email || p.user_email || <span style={{ color: 'var(--muted-2)' }}>konto usunięte</span>}</td>
                  <td><b>{planNames.get(p.plan_id) || p.plan_id}</b></td>
                  <td>{formatPLN(p.amount_grosze)}</td>
                  <td><span className={`badge ${STATUS_STYLE[p.status] || 'badge-gray'}`}>{STATUS_LABEL[p.status] || p.status}</span></td>
                  <td>{p.source === 'stripe' ? 'Stripe' : p.source === 'transfer' ? 'Przelew' : p.source === 'test' ? 'Test (symulacja)' : 'Administrator'}</td>
                  <td>
                    <div className="text-xs" style={{ color: 'var(--muted)' }}>
                      {p.paid_at ? `Opłacono: ${formatDatePl(p.paid_at, true)}` : 'Brak daty opłacenia'}
                      {p.stripe_session_id && <div className="mono truncate max-w-[180px]" title={p.stripe_session_id}>{p.stripe_session_id}</div>}
                      {p.note && <div className="mt-1 max-w-[240px] whitespace-normal">{p.note}</div>}
                    </div>
                    {(p.source === 'transfer' || (p.source === 'test' && (p.note || '').startsWith('TEST — przelew'))) && p.status === 'pending' && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <form action={adminConfirmTransfer}>
                          <input type="hidden" name="purchaseId" value={p.id} />
                          <button type="submit" className="btn btn-primary btn-sm"><Check size={13} /> Potwierdź wpłatę</button>
                        </form>
                        <form action={adminCancelTransfer}>
                          <input type="hidden" name="purchaseId" value={p.id} />
                          <button type="submit" className="btn btn-outline btn-sm"><X size={13} /> Anuluj</button>
                        </form>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
