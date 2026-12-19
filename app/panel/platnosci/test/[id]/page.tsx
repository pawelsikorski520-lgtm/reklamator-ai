import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { getDb, getPlan } from '@/lib/db';
import { isStripeConfigured } from '@/lib/payments';
import { formatPLN } from '@/lib/format';
import TestCheckout from '@/components/panel/TestCheckout';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Płatność testowa' };

export default async function TestPaymentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect('/logowanie?next=/panel/platnosci');
  const { id } = await params;

  const db = await getDb();
  const purchaseResult = await db.execute({ sql: 'SELECT id, user_id, plan_id, amount_grosze, status, source FROM purchases WHERE id = ?', args: [id] });
  const purchase = purchaseResult.rows[0] as unknown as { id: string; user_id: string | null; plan_id: string; amount_grosze: number; status: string; source: string } | undefined;
  const plan = await getPlan(purchase?.plan_id || '');

  const invalid = !purchase || purchase.user_id !== user.id || purchase.source !== 'test' || !plan;
  const finished = purchase?.status !== 'pending';

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Płatność testowa</h1>
          <p>Symulacja zakupu pakietu — bez prawdziwej karty i bez pobierania pieniędzy.</p>
        </div>
        <Link href="/cennik" className="btn btn-outline btn-sm"><ArrowLeft size={16} /> Wróć do cennika</Link>
      </div>

      {invalid ? (
        <div className="panel-card">
          <div className="panel-card-body">
            <h2 className="m-0 mb-2 text-lg font-extrabold">Nie znaleziono płatności testowej</h2>
            <p className="m-0 mb-4 text-sm" style={{ color: 'var(--muted)' }}>Link jest nieprawidłowy albo płatność należy do innego konta.</p>
            <Link href="/panel/platnosci" className="btn btn-primary btn-sm">Moje płatności</Link>
          </div>
        </div>
      ) : finished ? (
        <div className="panel-card">
          <div className="panel-card-body">
            <h2 className="m-0 mb-2 text-lg font-extrabold">Ta płatność testowa została już zakończona</h2>
            <p className="m-0 mb-4 text-sm" style={{ color: 'var(--muted)' }}>
              Status: <b>{purchase?.status === 'paid' ? 'opłacona (test)' : purchase?.status === 'cancelled' ? 'anulowana' : purchase?.status}</b>
            </p>
            <div className="flex flex-wrap gap-2">
              <Link href="/panel/platnosci" className="btn btn-primary btn-sm">Moje płatności</Link>
              {purchase?.status === 'cancelled' && <Link href="/cennik" className="btn btn-outline btn-sm">Spróbuj ponownie</Link>}
            </div>
          </div>
        </div>
      ) : (
        <>
          {isStripeConfigured() && (
            <div className="alert alert-warn mb-5" role="alert">
              <span>Płatności testowe są już wyłączone, bo Stripe jest skonfigurowany. Wróć do cennika, aby zapłacić prawdziwą płatnością.</span>
            </div>
          )}
          {!isStripeConfigured() && (purchase?.status === 'pending') && (
            <TestCheckout purchaseId={purchase!.id} planName={plan!.name} amountLabel={formatPLN(purchase!.amount_grosze)} />
          )}
        </>
      )}
    </>
  );
}
