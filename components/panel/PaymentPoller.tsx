'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, CircleAlert, Info, LoaderCircle } from 'lucide-react';
import { formatPLN } from '@/lib/format';

interface StatusData {
  status: string;
  planId: string | null;
  planName: string | null;
  amountGrosze: number;
  paidAt: string | null;
}

export default function PaymentPoller({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const [data, setData] = useState<StatusData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const attempts = useRef(0);
  const refreshed = useRef(false);

  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;
    let timer: number | undefined;

    async function check() {
      attempts.current += 1;
      try {
        const res = await fetch(`/api/payments/status?session_id=${encodeURIComponent(sessionId)}`, { cache: 'no-store' });
        const json = (await res.json()) as Partial<StatusData> & { error?: string };
        if (cancelled) return;
        if (!res.ok) {
          setError(json.error || 'Nie udało się sprawdzić statusu płatności.');
          return;
        }
        const next: StatusData = {
          status: json.status || 'pending',
          planId: json.planId ?? null,
          planName: json.planName ?? null,
          amountGrosze: json.amountGrosze ?? 0,
          paidAt: json.paidAt ?? null,
        };
        setData(next);
        setError(null);
        if (next.status === 'paid' || next.status === 'granted') {
          if (!refreshed.current) {
            refreshed.current = true;
            router.refresh();
          }
          return;
        }
        if (next.status === 'failed' || next.status === 'cancelled') return;
        if (attempts.current < 25) timer = window.setTimeout(check, 3000);
      } catch {
        if (!cancelled) setError('Brak połączenia z serwerem. Spróbujemy ponownie.');
        if (attempts.current < 25) timer = window.setTimeout(check, 4000);
      }
    }

    void check();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [sessionId, router]);

  if (!sessionId) return null;

  const status = data?.status || 'pending';
  const paid = status === 'paid' || status === 'granted';
  const failed = status === 'failed' || status === 'cancelled';

  return (
    <div className={`mb-6 rounded-2xl p-5 border ${paid ? 'bg-[color:var(--mint)] border-[#bfead8]' : failed ? 'bg-[color:var(--red-bg)] border-[#f4c9c4]' : 'bg-white border-[color:var(--line)]'}`} role="status" aria-live="polite">
      <div className="flex items-start gap-3">
        {paid ? <CheckCircle2 size={24} className="text-[color:var(--green-dark)] mt-0.5 shrink-0" /> : failed ? <CircleAlert size={24} className="text-[color:var(--red)] mt-0.5 shrink-0" /> : error ? <Info size={24} className="text-[color:var(--amber)] mt-0.5 shrink-0" /> : <LoaderCircle size={24} className="animate-spin text-[color:var(--green-dark)] mt-0.5 shrink-0" />}
        <div className="flex-1 min-w-0">
          {paid ? (
            <>
              <h2 className="font-extrabold text-lg m-0 mb-1">Płatność potwierdzona{data?.planName ? ` — pakiet ${data.planName}` : ''}</h2>
              <p className="text-sm m-0" style={{ lineHeight: 1.65 }}>Operator potwierdził płatność {data?.amountGrosze ? `na kwotę ${formatPLN(data.amountGrosze)}` : ''}. Funkcje pakietu są już aktywne na Twoim koncie. Możesz wrócić do generatora i wygenerować dokument.</p>
              <div className="flex flex-wrap gap-2 mt-3">
                <Link href="/generator" className="btn btn-primary btn-sm">Przejdź do generatora</Link>
                <Link href="/panel/dokumenty" className="btn btn-outline btn-sm">Moje dokumenty</Link>
              </div>
            </>
          ) : failed ? (
            <>
              <h2 className="font-extrabold text-lg m-0 mb-1">Płatność nie została potwierdzona</h2>
              <p className="text-sm m-0" style={{ lineHeight: 1.65 }}>Sesja płatności wygasła, została anulowana albo płatność się nie powiodła. Środki za pakiet nie zostały pobrane. Możesz spróbować ponownie.</p>
              <div className="mt-3"><Link href="/cennik" className="btn btn-primary btn-sm">Wróć do cennika</Link></div>
            </>
          ) : (
            <>
              <h2 className="font-extrabold text-lg m-0 mb-1">Potwierdzamy płatność…</h2>
              <p className="text-sm m-0" style={{ lineHeight: 1.65 }}>{error || 'Czekamy na potwierdzenie od operatora płatności. To zwykle kilka sekund. Nie zamykaj tej strony — status zaktualizuje się automatycznie.'}</p>
              {data?.planName && <p className="text-xs mt-2 mb-0" style={{ color: 'var(--muted)' }}>Pakiet: {data.planName}{data.amountGrosze ? ` · ${formatPLN(data.amountGrosze)}` : ''}</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
