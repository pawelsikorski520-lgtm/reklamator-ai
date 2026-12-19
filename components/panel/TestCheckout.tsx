'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, CircleAlert, CreditCard, FlaskConical, LoaderCircle, LockKeyhole, X } from 'lucide-react';

interface Props {
  purchaseId: string;
  planName: string;
  amountLabel: string;
}

export default function TestCheckout({ purchaseId, planName, amountLabel }: Props) {
  const [loading, setLoading] = useState<'pay' | 'cancel' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<'paid' | 'cancelled' | null>(null);

  async function send(action: 'pay' | 'cancel') {
    setError(null);
    setLoading(action);
    try {
      const res = await fetch('/api/payments/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ purchaseId, action }),
      });
      const json = (await res.json()) as { ok?: boolean; status?: string; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error || 'Nie udało się przetworzyć płatności testowej.');
        return;
      }
      setDone(action === 'pay' ? 'paid' : 'cancelled');
    } catch {
      setError('Brak połączenia z serwerem. Spróbuj ponownie.');
    } finally {
      setLoading(null);
    }
  }

  if (done === 'paid') {
    return (
      <div className="panel-card">
        <div className="panel-card-body" role="status">
          <div className="flex items-start gap-3">
            <CheckCircle2 size={26} className="text-[color:var(--green-dark)] mt-0.5 shrink-0" />
            <div>
              <h2 className="m-0 mb-2 text-xl font-extrabold">Płatność testowa potwierdzona</h2>
              <p className="m-0 text-sm" style={{ lineHeight: 1.65 }}>
                Pakiet <b>{planName}</b> jest już aktywny na Twoim koncie. To była symulacja — żadne prawdziwe pieniądze nie zostały pobrane.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/panel/platnosci" className="btn btn-primary btn-sm">Moje pakiety i płatności</Link>
                <Link href="/generator" className="btn btn-outline btn-sm">Przejdź do generatora</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (done === 'cancelled') {
    return (
      <div className="panel-card">
        <div className="panel-card-body" role="status">
          <div className="flex items-start gap-3">
            <CircleAlert size={26} className="text-[color:var(--red)] mt-0.5 shrink-0" />
            <div>
              <h2 className="m-0 mb-2 text-xl font-extrabold">Płatność testowa anulowana</h2>
              <p className="m-0 text-sm" style={{ lineHeight: 1.65 }}>Pakiet nie został aktywowany. Możesz spróbować ponownie w cenniku.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/cennik" className="btn btn-primary btn-sm">Wróć do cennika</Link>
                <Link href="/panel/platnosci" className="btn btn-outline btn-sm">Moje płatności</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="panel-card">
      <div className="panel-card-head">
        <h2 className="flex items-center gap-2"><CreditCard size={17} /> Płatność kartą testową</h2>
        <span className="badge badge-amber">TRYB TESTOWY</span>
      </div>
      <div className="panel-card-body">
        <div className="alert alert-info mb-5">
          <FlaskConical size={18} />
          <span>
            To płatność w trybie testowym. <b>Nie wpisuj prawdziwej karty.</b> Użyj karty testowej poniżej — żadne środki nie zostaną pobrane.
            Pakiet aktywuje się od razu po kliknięciu „Zapłać testowo”.
          </span>
        </div>

        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border p-4" style={{ borderColor: 'var(--line)', background: 'var(--paper)' }}>
          <div>
            <div className="text-xs uppercase tracking-wide" style={{ color: 'var(--muted)' }}>Pakiet</div>
            <div className="text-lg font-extrabold">{planName}</div>
          </div>
          <div className="text-right">
            <div className="text-xs uppercase tracking-wide" style={{ color: 'var(--muted)' }}>Kwota (testowo)</div>
            <div className="text-lg font-extrabold">{amountLabel}</div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 mb-2">
          <label className="field">
            <span>Numer karty testowej</span>
            <input className="input" value="4242 4242 4242 4242" readOnly inputMode="numeric" aria-label="Numer karty testowej" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="field">
              <span>Data ważności</span>
              <input className="input" value="12/34" readOnly aria-label="Data ważności karty testowej" />
            </label>
            <label className="field">
              <span>CVC</span>
              <input className="input" value="123" readOnly aria-label="Kod CVC karty testowej" />
            </label>
          </div>
        </div>

        {error && (
          <div className="alert alert-warn my-4" role="alert">
            <CircleAlert size={18} /> <span>{error}</span>
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" className="btn btn-primary" onClick={() => void send('pay')} disabled={loading !== null}>
            {loading === 'pay' ? <LoaderCircle size={16} className="animate-spin" /> : <LockKeyhole size={16} />}
            {loading === 'pay' ? 'Przetwarzam…' : `Zapłać testowo ${amountLabel}`}
          </button>
          <button type="button" className="btn btn-outline" onClick={() => void send('cancel')} disabled={loading !== null}>
            {loading === 'cancel' ? <LoaderCircle size={16} className="animate-spin" /> : <X size={16} />}
            Anuluj płatność
          </button>
        </div>
                  <p className="mt-4 mb-0 text-xs" style={{ color: 'var(--muted)' }}>
            To symulacja, więc nie potrzebujesz karty ani konta w żadnym serwisie płatniczym. Gdy administrator włączy Stripe, płatności kartą, BLIK-iem i przelewem obsłuży Stripe, a tryb testowy wyłączy się sam.
          </p>
      </div>
    </div>
  );
}
