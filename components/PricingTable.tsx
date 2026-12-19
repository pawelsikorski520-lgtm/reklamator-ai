'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Info, LoaderCircle, TriangleAlert } from 'lucide-react';
import type { Plan } from '@/lib/db';

function amount(priceGrosze: number): string {
  if (priceGrosze === 0) return '0';
  return new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(priceGrosze / 100);
}

interface Props {
  plans: Plan[];
  isLoggedIn: boolean;
  paymentsConfigured?: boolean;
  testMode?: boolean;
  autoCheckoutPlan?: string | null;
  cancelled?: boolean;
}

export default function PricingTable({ plans, isLoggedIn, paymentsConfigured = true, testMode = false, autoCheckoutPlan = null, cancelled = false }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(
    cancelled ? 'Płatność została przerwana. Nie pobraliśmy opłat — możesz wrócić do zakupu w każdej chwili.' : null,
  );
  const autoRef = useRef(false);

  const startCheckout = useCallback(
    async (planId: string) => {
      setError(null);
      setNotice(null);
      if (planId === 'free') {
        router.push('/generator');
        return;
      }
      if (!isLoggedIn) {
        router.push(`/logowanie?next=${encodeURIComponent(`/cennik?plan=${planId}&checkout=1`)}`);
        return;
      }
      setLoading(planId);
      try {
        const res = await fetch('/api/payments/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ planId }),
        });
        const data = (await res.json()) as { ok?: boolean; url?: string; error?: string; code?: string };
        if (res.ok && data.url) {
          window.location.assign(data.url);
          return;
        }
        if (data.code === 'LOGIN_REQUIRED') {
          router.push(`/logowanie?next=${encodeURIComponent(`/cennik?plan=${planId}&checkout=1`)}`);
          return;
        }
        setError(data.error || 'Nie udało się rozpocząć płatności. Spróbuj ponownie.');
      } catch {
        setError('Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.');
      } finally {
        setLoading(null);
      }
    },
    [isLoggedIn, router],
  );

  useEffect(() => {
    if (!autoCheckoutPlan || !isLoggedIn || autoRef.current) return;
    if (!plans.some((p) => p.id === autoCheckoutPlan && p.id !== 'free')) return;
    autoRef.current = true;
    window.history.replaceState(null, '', '/cennik');
    void startCheckout(autoCheckoutPlan);
  }, [autoCheckoutPlan, isLoggedIn, plans, startCheckout]);

  return (
    <div>
      {notice && (
        <div className="alert alert-info mb-5" role="status">
          <Info size={18} /> <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="alert alert-warn mb-5" role="alert">
          <TriangleAlert size={18} />
          <span>
            <strong>Płatność nie została rozpoczęta.</strong> {error}
          </span>
        </div>
      )}
      {!paymentsConfigured && (
        <div className={`alert mb-5 ${testMode ? 'alert-info' : 'alert-neutral'}`}>
          <Info size={18} />
          <span>
            Płatność odbywa się zwykłym przelewem na konto. Kliknij pakiet, zobaczysz dane do przelewu i tytuł wpłaty. Pakiet aktywuje się po potwierdzeniu wpłaty. Bez karty, bez konta w serwisie płatniczym i bez prowizji.
          </span>
        </div>
      )}
      <div className="pricing-grid">
        {plans.map((plan) => {
          const featured = plan.id === 'standard';
          const isFree = plan.id === 'free';
          return (
            <div key={plan.id} className={`plan-card ${featured ? 'featured' : ''}`}>
              {plan.badge && <span className="plan-badge">{plan.badge}</span>}
              <h3 className="plan-name">{plan.name}</h3>
              <p className="plan-tag">{plan.tagline}</p>
              <div className="plan-price">
                <span className="amount">{amount(plan.price_grosze)}</span>
                <span className="cur">zł{!isFree ? ' / jednorazowo' : ''}</span>
              </div>
              <ul className="plan-features">
                {plan.features.map((f) => (
                  <li key={f}>
                    <span className="tick"><Check size={12} strokeWidth={3} /></span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              {isFree ? (
                <Link href="/generator" className="btn btn-outline">
                  Sprawdź bezpłatnie
                </Link>
              ) : (
                <button
                  type="button"
                  className={`btn ${featured ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => void startCheckout(plan.id)}
                  disabled={loading !== null}
                >
                  {loading === plan.id ? (
                    <>
                      <LoaderCircle size={16} className="animate-spin" /> Przekierowuję…
                    </>
                  ) : (
                    <>Wybierz {plan.name}</>
                  )}
                </button>
              )}
            </div>
          );
        })}
      </div>
      <div className="pricing-note">
        <span><Check size={14} /> Płatność jednorazowa — bez subskrypcji</span>
        <span><Check size={14} /> Dostęp dopiero po potwierdzeniu płatności przez operatora</span>
        <span><Check size={14} /> Faktura dostępna w historii płatności</span>
      </div>
    </div>
  );
}
