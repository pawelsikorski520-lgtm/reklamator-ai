import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Clock, Info } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { getDb, getPlan, getSettings } from '@/lib/db';
import { formatPLN } from '@/lib/format';
import TransferBox from '@/components/panel/TransferBox';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Płatność przelewem' };

export default async function BankTransferPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect('/logowanie?next=/panel/platnosci');
  const { id } = await params;

  const db = await getDb();
  const purchaseResult = await db.execute({ sql: 'SELECT id, user_id, plan_id, amount_grosze, status, source, note FROM purchases WHERE id = ?', args: [id] });
  const purchase = purchaseResult.rows[0] as unknown as { id: string; user_id: string | null; plan_id: string; amount_grosze: number; status: string; source: string; note: string | null } | undefined;
  const plan = await getPlan(purchase?.plan_id || '');
  const isTransfer = purchase?.source === 'transfer';
  const isTestTransfer = purchase?.source === 'test' && (purchase?.note || '').startsWith('TEST — przelew');
  const invalid = !purchase || purchase.user_id !== user.id || (!isTransfer && !isTestTransfer) || !plan;

  if (invalid) {
    return (
      <>
        <div className="page-head">
          <div><h1>Płatność przelewem</h1><p>Zamówienie nie istnieje lub należy do innego konta.</p></div>
          <Link href="/cennik" className="btn btn-outline btn-sm"><ArrowLeft size={16} /> Wróć do cennika</Link>
        </div>
        <div className="panel-card"><div className="panel-card-body">
          <h2 className="m-0 mb-2 text-lg font-extrabold">Nie znaleziono zamówienia</h2>
          <Link href="/panel/platnosci" className="btn btn-primary btn-sm">Moje płatności</Link>
        </div></div>
      </>
    );
  }

  const s = await getSettings();
  const owner = s.bank_owner.trim() || s.company_name.trim() || 'Reklamator AI';
  const account = s.bank_account.trim();
  const title = `REKLAMATOR ${purchase!.id.slice(0, 8).toUpperCase()}`;
  const amountLabel = formatPLN(purchase!.amount_grosze);
  const pending = purchase!.status === 'pending';

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Płatność przelewem</h1>
          <p>Prosty przelew na konto. Bez karty, bez konta w serwisie płatniczym i bez prowizji.</p>
        </div>
        <Link href="/panel/platnosci" className="btn btn-outline btn-sm"><ArrowLeft size={16} /> Moje płatności</Link>
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4" style={{ borderColor: 'var(--line)', background: '#fff' }}>
        <div>
          <div className="text-xs uppercase tracking-wide" style={{ color: 'var(--muted)' }}>Pakiet</div>
          <div className="text-lg font-extrabold">{plan!.name}</div>
        </div>
        <div className="text-right">
          <div className="text-xs uppercase tracking-wide" style={{ color: 'var(--muted)' }}>Do zapłaty</div>
          <div className="text-lg font-extrabold">{amountLabel}</div>
        </div>
      </div>

      {pending ? (
        account ? (
          <TransferBox owner={owner} account={account} blikAvailable={Boolean(s.blik_phone.trim())} amountLabel={amountLabel} title={title} />
        ) : (
          <div className="alert alert-warn" role="alert">
            <Info size={18} />
            <span>Administrator nie wpisał jeszcze numeru konta do przelewów. Napisz do nas przez formularz kontaktowy — podamy dane do przelewu.</span>
          </div>
        )
      ) : purchase!.status === 'paid' ? (
        <div className="panel-card"><div className="panel-card-body" role="status">
          <div className="flex items-start gap-3">
            <CheckCircle2 size={26} className="text-[color:var(--green-dark)] mt-0.5 shrink-0" />
            <div>
              <h2 className="m-0 mb-2 text-xl font-extrabold">Wpłata potwierdzona</h2>
              <p className="m-0 text-sm" style={{ lineHeight: 1.65 }}>Pakiet <b>{plan!.name}</b> jest aktywny na Twoim koncie. Dziękujemy!</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/panel/platnosci" className="btn btn-primary btn-sm">Moje pakiety i płatności</Link>
                <Link href="/generator" className="btn btn-outline btn-sm">Przejdź do generatora</Link>
              </div>
            </div>
          </div>
        </div></div>
      ) : purchase!.status === 'cancelled' ? (
        <div className="panel-card"><div className="panel-card-body">
          <div className="flex items-start gap-3">
            <Clock size={26} className="text-[color:var(--muted)] mt-0.5 shrink-0" />
            <div>
              <h2 className="m-0 mb-2 text-xl font-extrabold">Zamówienie anulowane</h2>
              <p className="m-0 text-sm" style={{ lineHeight: 1.65 }}>To zamówienie przelewowe zostało anulowane. Jeśli wysłałeś wpłatę, skontaktuj się z nami przez formularz kontaktowy.</p>
              <div className="mt-4"><Link href="/cennik" className="btn btn-primary btn-sm">Wróć do cennika</Link></div>
            </div>
          </div>
        </div></div>
      ) : (
        <div className="alert alert-info" role="status">
          <Info size={18} /><span>Status zamówienia: <b>{purchase!.status}</b>.</span>
        </div>
      )}
    </>
  );
}
