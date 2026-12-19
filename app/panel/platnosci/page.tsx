import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { CreditCard, Info, LockKeyhole, Sparkles } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { getCreditSummary, getDb, getPlans } from '@/lib/db';
import { formatDatePl, formatPLN } from '@/lib/format';
import PaymentPoller from '@/components/panel/PaymentPoller';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Płatności i pakiety' };

const STATUS_STYLE: Record<string, string> = {
  paid: 'badge-green',
  granted: 'badge-blue',
  pending: 'badge-amber',
  failed: 'badge-red',
  cancelled: 'badge-gray',
};

const STATUS_LABEL: Record<string, string> = {
  paid: 'Opłacone',
  granted: 'Nadany przez obsługę',
  pending: 'Oczekuje na potwierdzenie',
  failed: 'Nieudana',
  cancelled: 'Anulowana',
};

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ session_id?: string; platnosc?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect('/logowanie?next=/panel/platnosci');
  const { session_id, platnosc } = await searchParams;
  const credits = await getCreditSummary(user.id);
  const plans = await getPlans(true);
  const planNames = new Map(plans.map((p) => [p.id, p.name]));
  const db = await getDb();
  const purchasesResult = await db.execute({ sql: 'SELECT id, plan_id, amount_grosze, status, source, created_at, paid_at FROM purchases WHERE user_id = ? ORDER BY created_at DESC LIMIT 40', args: [user.id] });
  const purchases = purchasesResult.rows as unknown as { id: string; plan_id: string; amount_grosze: number; status: string; source: string; created_at: string; paid_at: string | null }[];
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Płatności i pakiety</h1>
          <p>Twoje środki w pakietach oraz historia transakcji. Pakiety są jednorazowe — nic nie odnawia się automatycznie.</p>
        </div>
        <Link href="/cennik" className="btn btn-primary btn-sm"><Sparkles size={16} /> Dokup pakiet</Link>
      </div>

      {session_id && <PaymentPoller sessionId={session_id} />}
      {platnosc === 'test-ok' && (
        <div className="alert alert-info mb-5" role="status">
          <Info size={18} />
          <span><b>Płatność testowa zakończona.</b> Pakiet jest aktywny. To była symulacja — żadne prawdziwe pieniądze nie zostały pobrane.</span>
        </div>
      )}

      {!stripeConfigured && (
        <div className="alert alert-info mb-5">
          <LockKeyhole size={18} />
          <span>
            <b>Płatność odbywa się zwykłym przelewem.</b> Kliknij <Link href="/cennik" className="link">Dokup pakiet</Link>, zobacz dane do przelewu i zrób przelew ze swojego banku. Pakiet aktywuje się po potwierdzeniu wpłaty. Bez prowizji i bez karty.
          </span>
        </div>
      )}

      <div className="stat-grid">
        <div className="stat-card dark">
          <div className="top"><span className="lbl">Dokumenty</span><span className="ico"><Sparkles size={17} /></span></div>
          <div className="val">{credits.complaint}</div>
          <div className="sub">reklamacje do wygenerowania</div>
        </div>
        <div className="stat-card">
          <div className="top"><span className="lbl">Analizy odpowiedzi</span><span className="ico"><Info size={17} /></span></div>
          <div className="val">{credits.response}</div>
          <div className="sub">PREMIUM / PRO</div>
        </div>
        <div className="stat-card">
          <div className="top"><span className="lbl">Odwołania</span><span className="ico"><Info size={17} /></span></div>
          <div className="val">{credits.appeal}</div>
          <div className="sub">odwołania i projekty odpowiedzi</div>
        </div>
        <div className="stat-card">
          <div className="top"><span className="lbl">Analizy zdjęć</span><span className="ico"><Info size={17} /></span></div>
          <div className="val">{credits.ocr}</div>
          <div className="sub">OCR dokumentów · PDF: {credits.pdf ? 'tak' : 'nie'} · DOCX: {credits.docx ? 'tak' : 'nie'}</div>
        </div>
      </div>

      <div className="panel-grid-2">
        <div className="panel-card">
          <div className="panel-card-head">
            <h2 className="flex items-center gap-2"><CreditCard size={17} /> Historia płatności</h2>
            <span className="badge badge-gray">{purchases.length}</span>
          </div>
          {purchases.length === 0 ? (
            <div className="empty-state">
              <div className="ico"><CreditCard size={25} /></div>
              <h3>Brak transakcji</h3>
              <p>Nie kupiłeś jeszcze żadnego pakietu. Analiza wstępna i przykładowe pismo są bezpłatne, a pełny dokument kupisz od 14,99 zł.</p>
              <Link href="/cennik" className="btn btn-primary btn-sm">Zobacz pakiety</Link>
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Data</th><th>Pakiet</th><th>Kwota</th><th>Status</th><th>Źródło</th></tr></thead>
                <tbody>
                  {purchases.map((p) => (
                    <tr key={p.id}>
                      <td>{formatDatePl(p.created_at, true)}</td>
                      <td><b>{planNames.get(p.plan_id) || p.plan_id}</b></td>
                      <td>{formatPLN(p.amount_grosze)}</td>
                      <td><span className={`badge ${STATUS_STYLE[p.status] || 'badge-gray'}`}>{STATUS_LABEL[p.status] || p.status}</span></td>
                      <td>{p.source === 'stripe' ? 'Stripe' : p.source === 'transfer' ? 'Przelew' : p.source === 'test' ? 'Płatność testowa' : 'Nadany ręcznie'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="side-stack">
          <div className="panel-card">
            <div className="panel-card-head"><h2>Dostępne pakiety</h2><Link href="/cennik" className="link text-xs">Porównaj</Link></div>
            <div className="panel-card-body grid gap-3">
              {plans.filter((p) => p.id !== 'free').map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 text-sm">
                  <div>
                    <b>{p.name}</b>
                    <div className="text-xs" style={{ color: 'var(--muted)' }}>{p.tagline}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <b>{formatPLN(p.price_grosze)}</b>
                    <div><Link href={`/cennik?plan=${p.id}`} className="link text-xs">Wybierz</Link></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="side-card" style={{ background: 'var(--paper)' }}>
            <h3><Info size={16} className="text-[color:var(--green-dark)]" /> Jak działa potwierdzenie?</h3>
            <p>Po zapłacie w Stripe wracasz na tę stronę. Status sprawdzamy bezpośrednio u operatora i przez webhook. Pakiet aktywuje się dopiero po potwierdzeniu płatności — nigdy wcześniej. Jeśli płatność nie powiedzie się, środki nie są pobierane.</p>
          </div>
        </div>
      </div>
    </>
  );
}
